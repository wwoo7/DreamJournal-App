// Shared persistence for an LLM analysis pass (tags + memories) — used by the capture
// pipeline and by re-summarize, so both link/merge identically.
import type { MemoryUpsert, TagDraft } from '@/ai/types';
import { insertMemory, linkDreamTag, memoryByLabel, updateMemory, upsertTag } from '@/db/repo';
import { mergeMemory } from '@/engines';
import { newId } from '@/lib/id';

export async function linkTagsAndMemories(
  dreamId: string,
  tags: TagDraft[],
  memories: MemoryUpsert[],
  now: number,
): Promise<void> {
  for (const t of tags) {
    const tag = await upsertTag({
      id: newId('t'),
      label: t.label,
      category: t.category,
      colorKey: t.colorKey ?? null,
    });
    await linkDreamTag(dreamId, tag.id, t.weight ?? 0.5);
  }
  for (const m of memories) {
    // Merge into the same-label memory if it exists (recurring themes accumulate).
    const existing = await memoryByLabel(m.label);
    const merged = mergeMemory(existing, m, { dreamId, now });
    if (existing) {
      await updateMemory(existing.id, merged);
    } else {
      await insertMemory({
        id: newId('m'),
        kind: m.kind,
        label: m.label,
        firstSeenDreamId: dreamId,
        createdAt: now,
        ...merged,
      });
    }
  }
}
