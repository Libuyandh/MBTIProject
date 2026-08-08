"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { containsHighRiskText, fallbackFollowUps, type FollowUpQuestion } from "@/lib/followups";
import { createTemplateReport } from "@/lib/report";
import { QUESTIONNAIRE, scoreAssessment, type Dimension, type ScoreResult } from "@/lib/scoring";
import { track } from "@/lib/analytics";

type Stage = "intro" | "questionnaire" | "followup" | "report" | "safety";
type PersistedState = { version: 1; stage: Stage; questionIndex: number; answers: Record<string, number>; followUpAnswers: Record<string, string>; notes: Record<string, string> };

const STORAGE_KEY = "jianji-assessment-v1";
const emptyState: PersistedState = { version: 1, stage: "intro", questionIndex: 0, answers: {}, followUpAnswers: {}, notes: {} };
const labels = ["完全不符合", "比较不符合", "说不清", "比较符合", "完全符合"];
const dimensionNames: Record<Dimension, string> = { openness: "开放性", conscientiousness: "尽责性", extraversion: "外向性", agreeableness: "宜人性", emotionalStability: "情绪稳定性" };

function restore(): { state: PersistedState; recovered: boolean } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { state: emptyState, recovered: false };
    const saved = JSON.parse(raw) as PersistedState;
    const validStage = ["intro", "questionnaire", "followup", "report", "safety"].includes(saved.stage);
    const validIndex = Number.isInteger(saved.questionIndex) && saved.questionIndex >= 0 && saved.questionIndex < QUESTIONNAIRE.length;
    const validAnswers = Object.entries(saved.answers ?? {}).every(([id, value]) => QUESTIONNAIRE.some((item) => item.id === id) && Number.isInteger(value) && value >= 1 && value <= 5);
    if (saved.version === 1 && validStage && validIndex && validAnswers) return { state: saved, recovered: false };
  } catch { /* reset malformed local state */ }
  return { state: emptyState, recovered: true };
}

export default function Home() {
  const [state, setState] = useState<PersistedState>(emptyState);
  const [hydrated, setHydrated] = useState(false);
  const [followUps, setFollowUps] = useState<FollowUpQuestion[]>([]);
  const [shared, setShared] = useState(false);
  const [recoveryNotice, setRecoveryNotice] = useState(false);
  const [followUpSource, setFollowUpSource] = useState<"loading" | "ai" | "template">("template");

  useEffect(() => { const restored = restore(); setState(restored.state); setRecoveryNotice(restored.recovered); setHydrated(true); }, []);
  useEffect(() => { if (hydrated) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }, [state, hydrated]);

  const score = useMemo<ScoreResult | null>(() => {
    try { return Object.keys(state.answers).length === QUESTIONNAIRE.length ? scoreAssessment(state.answers) : null; } catch { return null; }
  }, [state.answers]);
  const report = score ? createTemplateReport(score.scores, Object.values(state.followUpAnswers)) : null;

  useEffect(() => {
    if (state.stage !== "followup" || !score || followUps.length) return;
    fetch("/api/followups", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ dimensions: score.followUpCandidates }) })
      .then((response) => response.ok ? response.json() : null)
      .then((payload) => { if (payload?.questions) { setFollowUps(payload.questions); setFollowUpSource(payload.source === "ai" ? "ai" : "template"); } })
      .catch(() => setFollowUpSource("template"));
  }, [state.stage, score, followUps.length]);

  const patchAssessmentState = (next: Partial<PersistedState>) => setState((current) => ({ ...current, ...next }));
  const start = () => { track("assessment_started"); patchAssessmentState({ stage: "questionnaire", questionIndex: 0 }); };
  const selectAnswer = (value: number) => {
    const item = QUESTIONNAIRE[state.questionIndex];
    patchAssessmentState({ answers: { ...state.answers, [item.id]: value } });
  };
  const finishQuestionnaire = () => {
    if (!score) return;
    setFollowUps([]);
    setFollowUpSource("loading"); track("questionnaire_completed"); track("followup_entered"); patchAssessmentState({ stage: "followup" });
  };
  const saveFollowUp = (question: FollowUpQuestion, answer: string) => patchAssessmentState({ followUpAnswers: { ...state.followUpAnswers, [question.id]: answer } });
  const saveNote = (question: FollowUpQuestion, note: string) => {
    if (containsHighRiskText(note)) { patchAssessmentState({ stage: "safety" }); return; }
    patchAssessmentState({ notes: { ...state.notes, [question.id]: note } });
  };
  const reset = () => { if (window.confirm("将清除这台设备上的本次测评进度，确定继续吗？")) { window.localStorage.removeItem(STORAGE_KEY); setState(emptyState); setFollowUps([]); setShared(false); } };

  if (!hydrated) return <main className="shell"><p className="loading">正在恢复本地进度…</p></main>;

  return <main className="shell">
    <header className="site-header"><a className="wordmark" href="#top">见己 <span>· AI 性格镜像</span></a><button className="quiet-button" onClick={reset}>清除本地数据</button></header>
    {state.stage === "intro" && <Intro onStart={start} />}
    {recoveryNotice && <p role="status" className="disclaimer">本地记录无法安全恢复，已为你重新开始。</p>}
    {state.stage === "questionnaire" && <Questionnaire state={state} onAnswer={selectAnswer} onChange={patchAssessmentState} onFinish={finishQuestionnaire} />}
    {state.stage === "followup" && score && <FollowUp questions={followUps.length ? followUps : fallbackFollowUps(score.followUpCandidates)} source={followUpSource} state={state} onAnswer={saveFollowUp} onNote={saveNote} onFinish={() => { track("assessment_completed"); patchAssessmentState({ stage: "report" }); }} />}
    {state.stage === "report" && score && report && <Report score={score} report={report} shared={shared} onShare={() => { track("share_card_generated"); setShared(true); }} onCloseShare={() => setShared(false)} />}
    {state.stage === "safety" && <Safety onReset={reset} />}
  </main>;
}

function Intro({ onStart }: { onStart: () => void }) {
  return <section id="top" className="intro"><p className="eyebrow">一份给自己的观察记录</p><h1>看见倾向，<br />不急着定义自己。</h1><p className="lede">用约 8–10 分钟完成 30 道标准量表题；若有需要，再做 3 道简短情境追问。结果保存在你的浏览器中。</p><div className="measure"><span>01</span><p><strong>五个连续维度</strong><br />开放性、尽责性、外向性、宜人性与情绪稳定性</p><span>02</span><p><strong>可恢复、可清除</strong><br />无需注册；你可以随时刷新继续，或清除本地记录。</p></div><aside className="disclaimer">用于自我探索，不构成心理或医学诊断。</aside><button className="primary-button" onClick={onStart}>开始测评 <span aria-hidden>→</span></button><p className="fine-print">18 岁及以上 · 不收集年龄、性别、职业或联系方式</p></section>
}

function Questionnaire({ state, onAnswer, onChange, onFinish }: { state: PersistedState; onAnswer: (value: number) => void; onChange: (next: Partial<PersistedState>) => void; onFinish: () => void }) {
  const item = QUESTIONNAIRE[state.questionIndex];
  const answer = state.answers[item.id];
  const progress = Math.round(((state.questionIndex + 1) / QUESTIONNAIRE.length) * 100);
  const next = () => state.questionIndex === QUESTIONNAIRE.length - 1 ? onFinish() : onChange({ questionIndex: state.questionIndex + 1 });
  return <section className="assessment"><div className="progress-meta"><span>标准量表 · {state.questionIndex + 1} / {QUESTIONNAIRE.length}</span><span>{progress}%</span></div><div className="progress-line"><i style={{ width: `${progress}%` }} /></div><p className="dimension-label">{dimensionNames[item.dimension]}</p><h2>{item.prompt}</h2><fieldset><legend className="sr-only">请选择与这句话的符合程度</legend><div className="likert">{labels.map((label, index) => <button key={label} className={answer === index + 1 ? "choice selected" : "choice"} onClick={() => onAnswer(index + 1)} aria-pressed={answer === index + 1}><b>{index + 1}</b><span>{label}</span></button>)}</div></fieldset><div className="navigation"><button className="quiet-button" disabled={state.questionIndex === 0} onClick={() => onChange({ questionIndex: state.questionIndex - 1 })}>上一题</button><button className="primary-button" disabled={!answer} onClick={next}>{state.questionIndex === QUESTIONNAIRE.length - 1 ? "进入情境追问" : "下一题"}</button></div></section>;
}

function FollowUp({ questions, source, state, onAnswer, onNote, onFinish }: { questions: FollowUpQuestion[]; source: "loading" | "ai" | "template"; state: PersistedState; onAnswer: (q: FollowUpQuestion, answer: string) => void; onNote: (q: FollowUpQuestion, note: string) => void; onFinish: () => void }) {
  const complete = questions.every((question) => state.followUpAnswers[question.id]);
  return <section className="followup"><p className="eyebrow">AI 情境追问 · {questions.length} 题</p><h2>让解释更贴近日常，<br />不会改变你的基础分数。</h2><p className="lede">当前为可恢复的模板追问。选择即可继续；补充文字完全可选。</p>{questions.map((question, index) => <fieldset className="scene" key={question.id}><legend><span>{String(index + 1).padStart(2, "0")}</span>{question.prompt}</legend>{question.options.map((option) => <button key={option} className={state.followUpAnswers[question.id] === option ? "scene-option selected" : "scene-option"} onClick={() => onAnswer(question, option)} aria-pressed={state.followUpAnswers[question.id] === option}>{option}</button>)}<label>可选补充（不会影响基础分数）<textarea value={state.notes[question.id] ?? ""} onChange={(event) => onNote(question, event.target.value)} maxLength={160} placeholder="一句话就够了，也可以留空" /></label></fieldset>)}<button className="primary-button" disabled={!complete} onClick={onFinish}>生成我的报告</button></section>;
}

function Report({ score, report, shared, onShare, onCloseShare }: { score: ScoreResult; report: ReturnType<typeof createTemplateReport>; shared: boolean; onShare: () => void; onCloseShare: () => void }) {
  return <section className="report"><p className="eyebrow">测评报告 · 基础评分 {score.scoringVersion}</p><h1>{score.prototype.name}</h1><p className="lede">{score.prototype.summary}</p><div className="tag-row">{score.prototype.keywords.map((tag) => <span key={tag}>{tag}</span>)}</div><p className="report-note">以下基础分数由标准量表的确定性规则生成；情境追问只用于丰富解释，不改变分数。</p><div className="scores">{report.dimensions.map((dimension) => <article key={dimension.id}><div><h3>{dimension.name}</h3><strong>{dimension.score}</strong></div><div className="score-track" aria-hidden><i style={{ width: `${dimension.score}%` }} /></div><p>{dimension.explanation}</p></article>)}</div><ReportList title="你可能会发挥的优势" entries={report.strengths} /><ReportList title="值得温和留意的地方" entries={report.blindSpots} /><ReportList title="职业协作" entries={report.workSuggestions} /><ReportList title="亲密关系" entries={report.relationshipSuggestions} /><section className="week-plan"><h2>七天成长计划</h2>{report.weekPlan.map((day) => <div key={day.day}><span>第 {day.day} 天</span><strong>{day.title}</strong><p>{day.action}</p></div>)}</section><aside className="disclaimer">{report.disclaimer}</aside><button className="primary-button" onClick={onShare}>生成分享卡</button>{shared && <ShareCardModal score={score} onClose={onCloseShare} />}</section>;
}

function ShareCardModal({ score, onClose }: { score: ScoreResult; onClose: () => void }) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    const previousOverflow = document.body.style.overflow;
    document.addEventListener("keydown", closeOnEscape);
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    return () => { document.removeEventListener("keydown", closeOnEscape); document.body.style.overflow = previousOverflow; };
  }, [onClose]);

  return <div className="share-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="share-modal" role="dialog" aria-modal="true" aria-labelledby="share-card-title"><button ref={closeButtonRef} className="share-modal-close" type="button" onClick={onClose} aria-label="关闭分享卡">×</button><div className="share-card"><p>见己 · AI 性格镜像</p><h2 id="share-card-title">{score.prototype.name}</h2><div>{score.prototype.keywords.join(" · ")}</div><small>这是一份自我探索的摘要，不含分数、原始答案或补充文字。</small></div></section></div>;
}

function ReportList({ title, entries }: { title: string; entries: string[] }) { return <section className="report-list"><h2>{title}</h2>{entries.map((entry) => <p key={entry}>{entry}</p>)}</section>; }

function Safety({ onReset }: { onReset: () => void }) { return <section className="safety"><p className="eyebrow">先照顾当下</p><h1>你不需要独自承受。</h1><p className="lede">我们不会基于这段文字继续生成性格解读。若你现在有伤害自己或无法保证安全的风险，请立即联系当地紧急服务、身边可信任的人，或前往最近的医疗机构。</p><p>如果可以，请现在做一件小事：离开可能造成伤害的物品，走到有人在的地方，或给一个人发消息说“我现在需要陪伴”。</p><button className="primary-button" onClick={onReset}>清除本次记录</button></section>; }
