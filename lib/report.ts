import type { Dimension, Scores } from "./scoring";

export type ReportDimension = {
  id: Dimension;
  name: string;
  score: number;
  explanation: string;
};

export type TemplateReport = {
  dimensions: ReportDimension[];
  strengths: string[];
  blindSpots: string[];
  workSuggestions: string[];
  relationshipSuggestions: string[];
  weekPlan: { day: number; title: string; action: string }[];
  disclaimer: string;
  followUpContext?: string;
};

const dimensionMeta: Record<Dimension, Omit<ReportDimension, "score">> = {
  openness: { id: "openness", name: "开放性", explanation: "你对新观点、想象与不同做法的接纳程度。高低都不是优劣，只反映偏好。" },
  conscientiousness: { id: "conscientiousness", name: "尽责性", explanation: "你组织任务、保持节奏和兑现承诺的倾向。高低都不是优劣，只反映偏好。" },
  extraversion: { id: "extraversion", name: "外向性", explanation: "你从外部互动获得能量和表达自己的倾向。高低都不是优劣，只反映偏好。" },
  agreeableness: { id: "agreeableness", name: "宜人性", explanation: "你在合作中关注协调、信任与他人感受的倾向。高低都不是优劣，只反映偏好。" },
  emotionalStability: { id: "emotionalStability", name: "情绪稳定性", explanation: "你在压力、变化和不确定性中保持平衡的倾向。高低都不是优劣，只反映偏好。" },
};

const strengths: Record<Dimension, string> = {
  openness: "能为熟悉的问题带来新视角，并留出探索空间。",
  conscientiousness: "能把重要目标拆成清晰步骤，并持续跟进。",
  extraversion: "能通过直接沟通带动讨论和行动。",
  agreeableness: "能在关系和合作中留意彼此的需要。",
  emotionalStability: "能在压力出现时为自己保留稳定的处理空间。",
};

const blindSpots: Record<Dimension, string> = {
  openness: "当新点子很多时，给当前选择一个明确的收束时点。",
  conscientiousness: "当安排被打乱时，允许计划留出一小段弹性。",
  extraversion: "在需要独处恢复时，提前说明自己的节奏与边界。",
  agreeableness: "照顾他人之前，也把自己的真实需求说出来。",
  emotionalStability: "不确定时，先把担心写成一个可以验证的小问题。",
};

export function createTemplateReport(scores: Scores, followUpAnswers: string[] = []): TemplateReport {
  const dimensions = (Object.keys(dimensionMeta) as Dimension[]).map((id) => ({ ...dimensionMeta[id], score: scores[id] }));
  const descending = [...dimensions].sort((left, right) => right.score - left.score);
  const ascending = [...dimensions].sort((left, right) => left.score - right.score);

  return {
    dimensions,
    strengths: descending.slice(0, 2).map((dimension) => strengths[dimension.id]),
    blindSpots: ascending.slice(0, 2).map((dimension) => blindSpots[dimension.id]),
    workSuggestions: [
      `在协作开始时，用一句话说明你的${descending[0].name}偏好，减少彼此猜测。`,
      "把一个本周目标缩小到下一步可完成的动作，并约定一次简短回看。",
    ],
    relationshipSuggestions: [
      "用“我现在更需要……”替代对对方动机的推断。",
      "在重要对话前，先确认彼此希望被理解、被支持，还是一起想办法。",
    ],
    weekPlan: [
      ["观察", "记录一次自己最投入或最消耗的时刻。"],
      ["命名", "用一个词写下当时最主要的需要。"],
      ["尝试", "为这项需要安排一个不超过十分钟的小行动。"],
      ["沟通", "向可信任的人清楚表达一次自己的偏好。"],
      ["整理", "移除一个让当前任务更难开始的小障碍。"],
      ["回看", "写下这个星期一个有效的做法和一个想调整的地方。"],
      ["选择", "为下周保留一个愿意继续的小行动。"],
    ].map(([title, action], index) => ({ day: index + 1, title, action: index === 2 ? `围绕${ascending[0].name}，${action}` : action })),
    disclaimer: "本报告用于自我探索，不构成心理或医学诊断；它描述的是回答所呈现的倾向，而不是固定标签。",
    followUpContext: followUpAnswers.length ? `你的情境选择提示：你更常${followUpAnswers[0]}。这只用于补充理解，不改变基础分数。` : undefined,
  };
}
