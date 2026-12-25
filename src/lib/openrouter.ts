import { parseInsight, type InsightData } from "@/lib/insights";
import { SITE_URL } from "@/lib/site";

// Free models are often busy, slow, or retired. Ask two at once, and if they
// fail or take too long, ask two more. The first good answer wins.
// "openrouter/free" picks any free model that is up, which keeps insights
// working even after the named ones are gone.
// Current list: https://openrouter.ai/models?max_price=0
const FIRST = ["particle-ai/particle-1:free", "nvidia/nemotron-3.5-super-vl:free"];
const BACKUP = ["openrouter/free", "nvidia/nemotron-3.5-lightning:free"];
const BACKUP_AFTER_MS = 12_000;
// The route may run for 60 seconds, so leave some to save the answer.
const TOTAL_MS = 54_000;

async function askModel(
  model: string,
  prompt: string,
  apiKey: string,
  signal: AbortSignal,
): Promise<InsightData> {
  const response = await fetch(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": SITE_URL,
        "X-Title": "Trackr",
      },
      body: JSON.stringify({
        model,
        max_tokens: 3000,
        reasoning: { effort: "low" },
        messages: [{ role: "user", content: prompt }],
      }),
    },
  );
  if (!response.ok) throw new Error(`${model} answered ${response.status}`);
  const body = await response.json();
  const content = body?.choices?.[0]?.message?.content;
  const insight = typeof content === "string" ? parseInsight(content) : null;
  if (!insight) throw new Error(`${model} gave an answer we can't use`);
  return insight;
}

/** Returns the first valid answer, or null when every model failed. */
export async function askForInsight(
  prompt: string,
  apiKey: string,
): Promise<InsightData | null> {
  const finished = new AbortController();
  const signal = AbortSignal.any([
    finished.signal,
    AbortSignal.timeout(TOTAL_MS),
  ]);
  const askAny = (models: string[]) =>
    Promise.any(
      models.map((model) =>
        askModel(model, prompt, apiKey, signal).catch((error) => {
          if (!finished.signal.aborted) {
            console.warn(`Insights: ${model} failed.`, String(error));
          }
          throw error;
        }),
      ),
    );

  const first = askAny(FIRST);
  const backup = Promise.race([
    first.catch(() => null),
    new Promise((resolve) => setTimeout(resolve, BACKUP_AFTER_MS)),
  ]).then(() => {
    finished.signal.throwIfAborted();
    return askAny(BACKUP);
  });

  try {
    return await Promise.any([first, backup]);
  } catch {
    return null;
  } finally {
    finished.abort(); // stop the slower ones
  }
}
