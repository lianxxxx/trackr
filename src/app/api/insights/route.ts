import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const models = [
  "openai/gpt-oss-120b:free",
  "meta-llama/llama-3.3-70b-instruct:free",
  "nvidia/nemotron-3-super-120b-a12b:free",
  "arcee-ai/trinity-large-preview:free",
  "stepfun/step-3.5-flash:free",
  "z-ai/glm-4.5-air:free",
  "nvidia/nemotron-nano-9b-v2:free",
];

const MAX_PROMPT_LENGTH = 6000;

// Per-user rate limit: 5 requests per 10 minutes.
// Kept in memory, so it is per server instance (best effort on serverless).
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const requests = new Map<string, number[]>();

function isRateLimited(userId: string) {
  const now = Date.now();
  const recent = (requests.get(userId) ?? []).filter(
    (t) => now - t < RATE_WINDOW_MS,
  );
  if (recent.length >= RATE_LIMIT) {
    requests.set(userId, recent);
    return true;
  }
  recent.push(now);
  requests.set(userId, recent);
  return false;
}

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);

export async function POST(request: NextRequest) {
  try {
    // Only signed-in users can generate insights.
    const token = request.headers
      .get("authorization")
      ?.replace(/^Bearer\s+/i, "");
    if (!token) {
      return NextResponse.json({ error: "Please log in again." }, { status: 401 });
    }
    const {
      data: { user },
    } = await supabase.auth.getUser(token);
    if (!user) {
      return NextResponse.json({ error: "Please log in again." }, { status: 401 });
    }

    if (isRateLimited(user.id)) {
      return NextResponse.json(
        { error: "Too many requests. Try again in a few minutes." },
        { status: 429 },
      );
    }

    const body = await request.json().catch(() => null);
    const prompt = body?.prompt;
    if (
      typeof prompt !== "string" ||
      prompt.trim().length === 0 ||
      prompt.length > MAX_PROMPT_LENGTH
    ) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "Server error." }, { status: 500 });
    }

    for (const modelId of models) {
      try {
        const response = await fetch(
          "https://openrouter.ai/api/v1/chat/completions",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/json",
              "HTTP-Referer": "https://trackrph.vercel.app",
              "X-Title": "Leyanne Mayo Finance Tracker",
            },
            body: JSON.stringify({
              model: modelId,
              messages: [{ role: "user", content: prompt }],
            }),
          },
        );

        const data = await response.json();

        if (data.choices?.[0]?.message?.content) {
          return NextResponse.json({ result: data.choices[0].message.content });
        }
      } catch (err) {
        console.error(`Error with ${modelId}:`, err);
      }
    }

    return NextResponse.json({ error: "All models failed." }, { status: 500 });
  } catch {
    return NextResponse.json({ error: "Server error." }, { status: 500 });
  }
}
