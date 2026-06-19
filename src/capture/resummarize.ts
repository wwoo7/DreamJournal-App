// Re-run the LLM analysis for an existing dream (used by the "Generate summary" button on
// Dream Detail, for dreams saved without a summary because the model refused/was offline).
// Throws on failure so the caller can surface a retry — unlike capture, where a failure is
// swallowed to keep the transcript.
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';

import { getAI } from '@/ai';
import { updateDream } from '@/db/repo';

import { linkTagsAndMemories } from './persistAnalysis';
import { refreshRecentTopics } from './refreshRecentTopics';

export async function resummarizeDream(id: string, transcript: string, now = Date.now()): Promise<void> {
  const ai = getAI();
  await activateKeepAwakeAsync('resummarize');
  try {
    const { summary } = await ai.llm.summarize(transcript);
    const tags = await ai.llm.extractTags(transcript);
    const memories = await ai.llm.extractMemories({ title: '', transcript }, []);
    await updateDream(id, { summary });
    await linkTagsAndMemories(id, tags, memories, now);
    await ai.rag.index(id, transcript).catch(() => undefined);
    await refreshRecentTopics({ now, ai }).catch(() => undefined);
  } finally {
    deactivateKeepAwake('resummarize');
  }
}
