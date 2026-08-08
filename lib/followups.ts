import type { Dimension } from "./scoring";

export type FollowUpQuestion = {
  id: string;
  dimension: Dimension;
  prompt: string;
  options: string[];
};

const names: Record<Dimension, string> = {
  openness: "开放性",
  conscientiousness: "尽责性",
  extraversion: "外向性",
  agreeableness: "宜人性",
  emotionalStability: "情绪稳定性",
};

export function fallbackFollowUps(dimensions: Dimension[]): FollowUpQuestion[] {
  return dimensions.concat(["emotionalStability"]).slice(0, 3).map((dimension, index) => ({
    id: `follow-up-${index + 1}`,
    dimension,
    prompt: `在需要运用${names[dimension]}的日常情境中，你通常更接近哪一种做法？`,
    options: ["我会先观察，再决定怎么回应", "我会按照当下的直觉直接行动", "会视对象和情境而调整", "很难一概而论"],
  }));
}

export function containsHighRiskText(text: string) {
  return /自杀|自残|伤害自己|结束生命|不想活/.test(text);
}
