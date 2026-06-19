// Memory merge — the structured user-model the LLM maintains is stored by us, not
// "inside" the model (BRIEF §5). When a new dream re-surfaces a known theme we merge
// rather than duplicate: bump the occurrence count, widen confidence, advance
// lastSeen. Pure; the repo persists the result.
import type { MemoryUpsert } from '@/ai/types';

export interface MergedMemory {
  confidence: number;
  occurrenceCount: number;
  summary: string;
  lastSeenDreamId: string;
  updatedAt: number;
}

export function mergeMemory(
  existing: { confidence: number; occurrenceCount: number; summary: string } | null,
  upsert: MemoryUpsert,
  ctx: { dreamId: string; now: number },
): MergedMemory {
  if (!existing) {
    return {
      confidence: upsert.confidence,
      occurrenceCount: 1,
      summary: upsert.summary,
      lastSeenDreamId: ctx.dreamId,
      updatedAt: ctx.now,
    };
  }
  return {
    confidence: Math.max(existing.confidence, upsert.confidence),
    occurrenceCount: existing.occurrenceCount + 1,
    summary: upsert.summary || existing.summary,
    lastSeenDreamId: ctx.dreamId,
    updatedAt: ctx.now,
  };
}
