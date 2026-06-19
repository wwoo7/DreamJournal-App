// Insight (cached LLM report) freshness + windowing. The Home "Recent topics" card
// is regenerated when its rolling window has rolled past or new dreams arrived.
import type { DreamLLM } from '@/ai/types';
import type { NewInsight } from '@/db/schema';
import { newId } from '@/lib/id';

export const DAY_MS = 86_400_000;

export interface InsightWindow {
  periodStart: number;
  periodEnd: number;
}

/** Rolling last-30-days window ending now. */
export function recentTopicsWindow(now: number, days = 30): InsightWindow {
  return { periodStart: now - days * DAY_MS, periodEnd: now };
}

export function insightStale(
  insight: { periodEnd: number; generatedAt: number },
  now: number,
  latestDreamAt?: number,
): boolean {
  if (now > insight.periodEnd) return true;
  if (latestDreamAt != null && latestDreamAt > insight.generatedAt) return true;
  return false;
}

/** Count theme-tag occurrences across the window, most frequent first (ties: A–Z). */
export function aggregateThemes(themeLabels: string[]): { label: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const label of themeLabels) counts.set(label, (counts.get(label) ?? 0) + 1);
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export interface RecentTopicsInput {
  now: number;
  days?: number;
  /** Dreams inside the window — title + summary feed the LLM's prose. */
  dreams: { title: string; summary: string }[];
  /** Theme-tag labels across the window — one entry per dream→theme link. */
  themeLabels: string[];
  llm: Pick<DreamLLM, 'generateInsight'>;
}

/** Assemble a "recent_topics" insight row: theme counts are computed here (factual),
 *  the LLM writes only the reflective body + suggestion. Returns null when the window
 *  holds no dreams. Pure of the DB, so it unit-tests with the deterministic mock. */
export async function buildRecentTopicsInsight(input: RecentTopicsInput): Promise<NewInsight | null> {
  if (input.dreams.length === 0) return null;
  const { periodStart, periodEnd } = recentTopicsWindow(input.now, input.days ?? 30);
  const themes = aggregateThemes(input.themeLabels);
  const { body, suggestion } = await input.llm.generateInsight({ dreams: input.dreams, themes });
  return {
    id: newId('i'),
    kind: 'recent_topics',
    periodStart,
    periodEnd,
    body,
    themesJson: themes,
    suggestion,
    generatedAt: input.now,
  };
}
