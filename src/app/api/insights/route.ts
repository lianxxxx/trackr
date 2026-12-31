import { NextRequest, NextResponse } from "next/server";
import { en } from "@/lib/copy/en";
import { APP_TIME_ZONE, monthKey, shiftMonth, todayISO } from "@/lib/dates";
import { fetchAll } from "@/lib/fetchAll";
import { buildInsightPrompt } from "@/lib/insights";
import { askForInsight } from "@/lib/openrouter";
import { createUserClient } from "@/lib/supabase";
import type { TransactionType } from "@/lib/types";

const ERRORS = en.ai.errors;

export const maxDuration = 60;

/** The app shows its own words for each code, in the language picked there. */
const fail = (status: number, code: keyof typeof ERRORS) =>
  NextResponse.json({ code, error: ERRORS[code] }, { status });

// Two limits. The short one stops bursts, but lives in memory, so each server
// instance has its own. The daily one counts saved answers. Both are low because everyone shares one
// free OpenRouter quota.
const BURST_LIMIT = 5;
const BURST_WINDOW_MS = 10 * 60 * 1000;
const DAILY_LIMIT = 5;
const DAY_MS = 24 * 60 * 60 * 1000;
const recentRequests = new Map<string, number[]>();

function isBursting(userId: string): boolean {
  const now = Date.now();
  for (const [id, times] of recentRequests) {
    const recent = times.filter((t) => now - t < BURST_WINDOW_MS);
    if (recent.length > 0) recentRequests.set(id, recent);
    else recentRequests.delete(id);
  }
  const times = recentRequests.get(userId) ?? [];
  if (times.length >= BURST_LIMIT) return true;
  recentRequests.set(userId, [...times, now]);
  return false;
}

// Takes no input on purpose: the server reads the user's own totals and writes
// the prompt itself, so this can't be used as a free general chatbot.
export async function POST(request: NextRequest) {
  try {
    const token = request.headers
      .get("authorization")
      ?.replace(/^Bearer\s+/i, "");
    if (!token) return fail(401, "login");

    const supabase = createUserClient(token);
    const { data: auth } = await supabase.auth.getUser(token);
    const user = auth.user;
    if (!user) return fail(401, "login");

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      console.error("Insights: OPENROUTER_API_KEY is not set");
      return fail(503, "off");
    }

    const { count, error: countError } = await supabase
      .from("insights")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("created_at", new Date(Date.now() - DAY_MS).toISOString());
    if (countError) throw countError;
    if ((count ?? 0) >= DAILY_LIMIT) {
      return fail(429, "daily");
    }

    const today = todayISO(new Date(), APP_TIME_ZONE);
    const rows = await fetchAll((from, to) =>
      supabase
        .from("transactions")
        .select("amount, type, category, date")
        .eq("user_id", user.id)
        .gte("date", `${shiftMonth(monthKey(today), -1)}-01`)
        .order("date")
        .order("id")
        .range(from, to),
    );
    if (rows.length === 0) {
      return fail(400, "empty");
    }

    if (isBursting(user.id)) {
      return fail(429, "burst");
    }

    const prompt = buildInsightPrompt(
      rows.map((row) => ({
        amount: Number(row.amount),
        type: row.type as TransactionType,
        category: String(row.category),
        date: String(row.date),
      })),
      today,
    );
    const data = await askForInsight(prompt, apiKey);
    if (!data) {
      return fail(502, "busy");
    }

    const { data: saved, error: saveError } = await supabase
      .from("insights")
      .insert({ user_id: user.id, data })
      .select("id, created_at")
      .single();
    if (saveError) console.error("Insights: could not save", saveError.code);

    return NextResponse.json({
      insight: {
        id: saved?.id ?? crypto.randomUUID(),
        createdAt: saved?.created_at ?? new Date().toISOString(),
        data,
      },
    });
  } catch (error) {
    console.error("Insights: request failed", error);
    return fail(500, "broken");
  }
}
