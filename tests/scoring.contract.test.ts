import { describe, expect, it } from "vitest";
import { QUESTIONNAIRE, scoreAssessment } from "@/lib/scoring";

describe("标准量表评分契约", () => {
  it("将正向 5 分和反向 1 分归一为每个维度 100 分", () => {
    const answers = Object.fromEntries(
      QUESTIONNAIRE.map((question) => [question.id, question.reverse ? 1 : 5]),
    );

    const result = scoreAssessment(answers);

    expect(result.scores).toEqual({
      openness: 100,
      conscientiousness: 100,
      extraversion: 100,
      agreeableness: 100,
      emotionalStability: 100,
    });
    expect(result.scoringVersion).toBe("2026-08-v1");
  });

  it("拒绝缺失答案，而不是产出不完整的基础分数", () => {
    expect(() => scoreAssessment({})).toThrow("请完成全部 30 道题目");
  });
});
