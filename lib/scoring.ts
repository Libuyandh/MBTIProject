export const DIMENSIONS = [
  "openness",
  "conscientiousness",
  "extraversion",
  "agreeableness",
  "emotionalStability",
] as const;

export type Dimension = (typeof DIMENSIONS)[number];
export type LikertAnswer = 1 | 2 | 3 | 4 | 5;

export type QuestionnaireItem = {
  id: string;
  dimension: Dimension;
  prompt: string;
  reverse: boolean;
};

const items = (dimension: Dimension, prompts: readonly [string, boolean][]) =>
  prompts.map(([prompt, reverse], index) => ({
    id: `${dimension}-${index + 1}`,
    dimension,
    prompt,
    reverse,
  }));

export const QUESTIONNAIRE: readonly QuestionnaireItem[] = [
  ...items("openness", [
    ["我喜欢接触陌生的观点，哪怕它会挑战原有想法。", false],
    ["面对没有标准答案的问题，我通常愿意多想几种可能。", false],
    ["我会主动留意艺术、故事或设计里的新鲜表达。", false],
    ["我更愿意沿用熟悉的方法，不太想尝试新的做法。", true],
    ["抽象的讨论常让我觉得没有必要。", true],
    ["只要事情实用，我不太在意它有没有新的视角。", true],
  ]),
  ...items("conscientiousness", [
    ["我会把要做的事整理成清晰的顺序。", false],
    ["即使没人催促，我也会尽量按约定完成任务。", false],
    ["开始一件重要事情前，我通常会先做好准备。", false],
    ["我常常拖到最后一刻才处理该做的事。", true],
    ["我的物品和安排经常处于比较混乱的状态。", true],
    ["遇到琐碎步骤时，我容易半途放下。", true],
  ]),
  ...items("extraversion", [
    ["在熟悉或陌生的人群中，我通常愿意先开口。", false],
    ["与人互动会让我感到更有精神。", false],
    ["我享受把自己的想法说出来，并获得即时回应。", false],
    ["长时间社交后，我只想一个人安静下来。", true],
    ["我往往更愿意把关注放在身边，而不是成为焦点。", true],
    ["需要快速表达时，我经常选择先不说。", true],
  ]),
  ...items("agreeableness", [
    ["意见不同时，我会努力先理解对方在担心什么。", false],
    ["我愿意在力所能及的范围内支持别人。", false],
    ["合作时，我通常会留意自己的表达会不会让人难堪。", false],
    ["别人不按我的想法做时，我很难不感到不耐烦。", true],
    ["我常会先假定别人有自己的目的。", true],
    ["为了赢得争论，我可以不太在意对方的感受。", true],
  ]),
  ...items("emotionalStability", [
    ["压力出现时，我通常能先稳定下来再处理。", false],
    ["计划有变化时，我往往能较快调整。", false],
    ["我能区分一时的情绪和真正需要采取的行动。", false],
    ["小小的失误会让我反复担心很久。", true],
    ["不确定的事情很容易让我紧绷。", true],
    ["我常常因为可能出错而难以开始。", true],
  ]),
];

export type Scores = Record<Dimension, number>;

export type ScoreResult = {
  scoringVersion: "2026-08-v1";
  scores: Scores;
  consistency: number;
  dimensionConfidence: Record<Dimension, number>;
  followUpCandidates: Dimension[];
  prototype: Prototype;
};

export type Prototype = {
  id: string;
  name: string;
  summary: string;
  keywords: string[];
};

const prototypes: readonly Prototype[] = [
  { id: "curious-observer", name: "好奇观察者", summary: "善于从细节和新角度理解周围的人与事。", keywords: ["探索", "体察", "新视角"] },
  { id: "steady-crafter", name: "稳健打磨者", summary: "偏好用可靠的节奏，把想法一步步变成成果。", keywords: ["专注", "秩序", "落实"] },
  { id: "open-connector", name: "开放连接者", summary: "乐于交流和尝试，能让不同的人与想法相遇。", keywords: ["连接", "表达", "好奇"] },
  { id: "quiet-anchor", name: "安静定锚者", summary: "在不张扬中保持稳定，为关系和任务提供支点。", keywords: ["沉静", "可靠", "边界"] },
  { id: "careful-navigator", name: "审慎导航者", summary: "会先看清风险与选择，再找到适合自己的前进方式。", keywords: ["判断", "准备", "调整"] },
  { id: "warm-collaborator", name: "温和协作者", summary: "重视互相理解，擅长让合作保持舒适与清晰。", keywords: ["共情", "协调", "信任"] },
  { id: "practical-explorer", name: "务实探索者", summary: "愿意尝试新方向，也会关注它是否真正可行。", keywords: ["实验", "行动", "复盘"] },
  { id: "focused-builder", name: "专注建构者", summary: "能把复杂目标拆开，在自己的节奏中持续推进。", keywords: ["结构", "坚持", "深度"] },
  { id: "lively-starter", name: "活力发起者", summary: "常以直接的行动和表达，为事情带来启动能量。", keywords: ["主动", "热情", "带动"] },
  { id: "thoughtful-supporter", name: "体贴支持者", summary: "会细致留意他人的感受，并用实际方式回应。", keywords: ["关照", "耐心", "支持"] },
  { id: "adaptive-balancer", name: "灵活平衡者", summary: "能在变化与需要之间调节，寻找不失真的平衡。", keywords: ["弹性", "平衡", "韧性"] },
  { id: "independent-reflector", name: "独立思考者", summary: "习惯先在内心形成判断，再选择合适的表达时机。", keywords: ["自主", "思辨", "沉着"] },
];

const rounded = (value: number) => Math.round(value * 100) / 100;

const normalizedAnswer = (answer: LikertAnswer, reverse: boolean) =>
  reverse ? 6 - answer : answer;

export function scoreAssessment(answers: Record<string, number>): ScoreResult {
  if (QUESTIONNAIRE.some((question) => !Number.isInteger(answers[question.id]) || answers[question.id] < 1 || answers[question.id] > 5)) {
    throw new Error("请完成全部 30 道题目");
  }

  const normalizedByDimension = Object.fromEntries(DIMENSIONS.map((dimension) => [
    dimension,
    QUESTIONNAIRE.filter((item) => item.dimension === dimension).map((item) => normalizedAnswer(answers[item.id] as LikertAnswer, item.reverse)),
  ])) as Record<Dimension, number[]>;

  const scores = Object.fromEntries(
    DIMENSIONS.map((dimension) => {
      const values = normalizedByDimension[dimension];
      const total = values.reduce((sum, value) => sum + value, 0);
      return [dimension, Math.round(((total / values.length - 1) / 4) * 100)];
    }),
  ) as Scores;

  const dimensionConfidence = Object.fromEntries(DIMENSIONS.map((dimension) => {
    const values = normalizedByDimension[dimension];
    const average = values.reduce((sum, value) => sum + value, 0) / values.length;
    const spread = values.reduce((sum, value) => sum + Math.abs(value - average), 0) / values.length;
    return [dimension, rounded(Math.max(0, 1 - spread / 2))];
  })) as Record<Dimension, number>;
  const spreads = DIMENSIONS.map((dimension) => 1 - dimensionConfidence[dimension]);
  const consistency = rounded(Math.max(0, 1 - spreads.reduce((sum, value) => sum + value, 0) / (spreads.length * 2)));
  const followUpCandidates = [...DIMENSIONS].sort((left, right) => dimensionConfidence[left] - dimensionConfidence[right] || Math.abs(scores[left] - 50) - Math.abs(scores[right] - 50)).slice(0, 2);

  return { scoringVersion: "2026-08-v1", scores, consistency, dimensionConfidence, followUpCandidates, prototype: matchPrototype(scores) };
}

export function matchPrototype(scores: Scores): Prototype {
  const ordered = [...DIMENSIONS].sort((left, right) => scores[right] - scores[left]);
  const first = ordered[0];
  const second = ordered[1];
  const matchingIndex: Record<Dimension, Record<Dimension, number>> = {
    openness: { conscientiousness: 6, extraversion: 2, agreeableness: 0, emotionalStability: 10, openness: 0 },
    conscientiousness: { openness: 1, extraversion: 7, agreeableness: 5, emotionalStability: 4, conscientiousness: 1 },
    extraversion: { openness: 2, conscientiousness: 8, agreeableness: 5, emotionalStability: 8, extraversion: 2 },
    agreeableness: { openness: 0, conscientiousness: 5, extraversion: 9, emotionalStability: 9, agreeableness: 9 },
    emotionalStability: { openness: 10, conscientiousness: 4, extraversion: 10, agreeableness: 3, emotionalStability: 10 },
  };
  return prototypes[matchingIndex[first][second]];
}
