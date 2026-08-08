import { NextResponse } from "next/server";
import { z } from "zod";
import { fallbackFollowUps } from "@/lib/followups";
import { DIMENSIONS } from "@/lib/scoring";

const requestSchema = z.object({ dimensions: z.array(z.enum(DIMENSIONS)).min(1).max(3) });
const responseSchema = z.object({
  questions: z.array(z.object({
    id: z.string().min(1),
    dimension: z.enum(DIMENSIONS),
    prompt: z.string().min(8).max(120),
    options: z.array(z.string().min(1).max(40)).length(4),
  })).min(3).max(3),
});

export async function POST(request: Request) {
  const parsed = requestSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "追问维度无效" }, { status: 400 });

  const fallback = { source: "template", questions: fallbackFollowUps(parsed.data.dimensions) };
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) return NextResponse.json(fallback);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), Number(process.env.DEEPSEEK_TIMEOUT_MS ?? 8_000));
  try {
    const response = await fetch(`${process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com/v1"}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
      signal: controller.signal,
      body: JSON.stringify({
        model: process.env.DEEPSEEK_MODEL ?? "deepseek-chat",
        response_format: { type: "json_object" },
        messages: [{ role: "system", content: "你为中文自我探索产品生成三道简短、日常、非诊断式的选择题。只输出 JSON：{questions:[{id,dimension,prompt,options}]}。每题四个选项；不使用病理标签、治疗建议或医疗判断。" }, { role: "user", content: JSON.stringify({ dimensions: parsed.data.dimensions }) }],
      }),
    });
    const payload = await response.json();
    const content = payload?.choices?.[0]?.message?.content;
    const validated = responseSchema.safeParse(typeof content === "string" ? JSON.parse(content) : null);
    return validated.success ? NextResponse.json({ source: "ai", ...validated.data }) : NextResponse.json(fallback);
  } catch {
    return NextResponse.json(fallback);
  } finally {
    clearTimeout(timeout);
  }
}
