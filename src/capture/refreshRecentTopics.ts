// Regenerates the rolling "recent topics" insight (the Home card + Reports screen)
// from the dreams in the trailing window. Called from the capture pipeline while the
// LLM is still hot (RAM-phased), so a real user's reports populate without a separate
// model load. Idempotent: a single insight row per kind, regenerated only when stale.
import { getAI } from '@/ai';
import type { AISuite } from '@/ai/types';
import { dreamsSince, latestInsight, replaceInsight, themeLabelsForDreams } from '@/db/repo';
import { buildRecentTopicsInsight, insightStale, recentTopicsWindow } from '@/engines';

export interface RefreshRecentTopicsOptions {
  now?: number;
  days?: number;
  ai?: AISuite;
}

export async function refreshRecentTopics(opts: RefreshRecentTopicsOptions = {}): Promise<void> {
  const now = opts.now ?? Date.now();
  const days = opts.days ?? 30;
  const ai = opts.ai ?? getAI();
  const { periodStart } = recentTopicsWindow(now, days);

  const windowDreams = await dreamsSince(periodStart);
  if (windowDreams.length === 0) return; // nothing to reflect on yet

  // Skip the LLM call if the cached report still covers the window and no newer dream.
  const latest = await latestInsight('recent_topics');
  if (latest && !insightStale(latest, now, windowDreams[0].recordedAt)) return;

  const themeLabels = await themeLabelsForDreams(windowDreams.map((d) => d.id));
  const insight = await buildRecentTopicsInsight({
    now,
    days,
    dreams: windowDreams.map((d) => ({ title: d.title, summary: d.summary })),
    themeLabels,
    llm: ai.llm,
  });
  // Skip when the LLM produced no usable body (e.g. malformed JSON) so Home never shows junk.
  if (insight?.body) await replaceInsight('recent_topics', insight);
}
