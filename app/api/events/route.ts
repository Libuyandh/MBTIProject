import { NextResponse } from "next/server";
import { z } from "zod";

const eventSchema = z.object({ event: z.enum(["assessment_started", "questionnaire_completed", "followup_entered", "assessment_completed", "report_viewed", "growth_plan_viewed", "share_card_generated"]) });

export async function POST(request: Request) {
  const parsed = eventSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "无效事件" }, { status: 400 });
  const endpoint = process.env.ANALYTICS_ENDPOINT;
  if (endpoint) await fetch(endpoint, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(parsed.data) }).catch(() => undefined);
  return new NextResponse(null, { status: 204 });
}
