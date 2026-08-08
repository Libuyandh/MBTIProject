export type AnalyticsEvent = "assessment_started" | "questionnaire_completed" | "followup_entered" | "assessment_completed" | "report_viewed" | "growth_plan_viewed" | "share_card_generated";

export function track(event: AnalyticsEvent) {
  if (typeof window === "undefined") return;
  void fetch("/api/events", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ event }), keepalive: true }).catch(() => undefined);
}
