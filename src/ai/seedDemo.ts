// Writes the deterministic demo state (DB collections + singleton stores) so the
// simulator reproduces the mockup. __DEV__-only at the call site; idempotent.
import {
  dreamCount,
  insertChatMessage,
  insertChatSession,
  insertDream,
  insertInsight,
  insertMemory,
  linkDreamTag,
  upsertTag,
} from '@/db/repo';
import { useModelStore } from '@/store/useModelStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { usePrefsStore } from '@/store/usePrefsStore';
import { useProfileStore } from '@/store/useProfileStore';

import {
  DEMO_CHAT,
  DEMO_DREAMS,
  DEMO_INSIGHT,
  DEMO_MEMORIES,
  DEMO_PROFILE,
  DEMO_TAGS,
} from './mock/demoData';

export async function seedDemo(): Promise<void> {
  if ((await dreamCount()) > 0) return; // already seeded

  for (const t of DEMO_TAGS) await upsertTag(t);
  for (const { dream, moodTagIds, themeTags } of DEMO_DREAMS) {
    await insertDream(dream);
    for (const tagId of moodTagIds) await linkDreamTag(dream.id, tagId);
    for (const { id: tagId, weight } of themeTags) await linkDreamTag(dream.id, tagId, weight);
  }
  for (const m of DEMO_MEMORIES) await insertMemory(m);
  await insertInsight(DEMO_INSIGHT);
  await insertChatSession(DEMO_CHAT.session);
  for (const msg of DEMO_CHAT.messages) await insertChatMessage(msg);

  useProfileStore.getState().update(DEMO_PROFILE);
  usePrefsStore.getState().setTheme('vibrant');
  useModelStore.getState().markDownloaded('ggml-large-v3-turbo-q5_0');
  useModelStore.getState().markDownloaded('LFM2_5_1_2B_INSTRUCT');
  useOnboardingStore.getState().finish();
}
