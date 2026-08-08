import { describe, expect, it } from "vitest";
import { createTemplateReport } from "@/lib/report";

describe("报告公开契约", () => {
  it("在没有 AI 增强时仍提供完整、非诊断式的报告与七天计划", () => {
    const report = createTemplateReport({
      openness: 72,
      conscientiousness: 48,
      extraversion: 36,
      agreeableness: 68,
      emotionalStability: 55,
    });

    expect(report.dimensions).toHaveLength(5);
    expect(report.strengths.length).toBeGreaterThan(0);
    expect(report.blindSpots.length).toBeGreaterThan(0);
    expect(report.workSuggestions.length).toBeGreaterThan(0);
    expect(report.relationshipSuggestions.length).toBeGreaterThan(0);
    expect(report.weekPlan).toHaveLength(7);
    expect(report.disclaimer).toContain("不构成心理或医学诊断");
  });
});
