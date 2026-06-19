// The automatic capture pipeline: transcribe → title+summary → tags → memories →
// embed → persist. Runs against the AI suite (mock on the simulator, real models on
// device). On device the real impls phase model load/use/unload so Whisper and the
// LLM are never resident together (BRIEF §8); the temp 16 kHz audio is deleted after
// transcription. `onPhase` drives the Processing screen; `pace` makes the mock's
// instant steps legible (0 in tests).
import { aiBackend, getAI } from '@/ai';
import { activeLlmId, activeSttId } from '@/ai/activeModels';
import type { MemoryUpsert, SpeechLanguage, TagDraft } from '@/ai/types';
import { deleteRecording } from '@/audio';
import { insertDream } from '@/db/repo';
import { newId } from '@/lib/id';
import { useModelStore } from '@/store/useModelStore';

import { linkTagsAndMemories } from './persistAnalysis';
import { refreshRecentTopics } from './refreshRecentTopics';

export type CapturePhase = 'downloading' | 'transcribing' | 'summarizing' | 'reflecting' | 'saving';

/** Thrown when the up-front model download fails (no connection / no free disk). Distinct
 *  from a generic capture failure so the UI can show accurate, actionable copy. */
export class ModelDownloadError extends Error {
  constructor() {
    super('model download failed');
    this.name = 'ModelDownloadError';
  }
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** A short title from the transcript when the LLM can't provide one (incl. CJK, no spaces). */
function fallbackTitle(text: string): string {
  const t = text.trim().replace(/\s+/g, ' ');
  if (!t) return 'Untitled dream';
  return t.length > 42 ? `${t.slice(0, 42)}…` : t;
}

export interface EnrichOptions {
  audioPath: string;
  language: SpeechLanguage;
  /** Recorder-measured duration (s); preferred over the STT-reported value when present. */
  measuredDurationSec?: number;
  now?: number;
  pace?: number;
  onPhase?: (phase: CapturePhase) => void;
  /** 0–100 model-download progress, reported during the 'downloading' phase. */
  onProgress?: (pct: number) => void;
}

export async function enrichDream(opts: EnrichOptions): Promise<string> {
  const ai = getAI();
  const now = opts.now ?? Date.now();
  const pace = opts.pace ?? 450;
  const id = newId('d');

  // First real capture on a fallback device may still need to fetch models (small Whisper +
  // the quantized LLM). Do it up-front WITH progress so the screen shows "Downloading…"
  // instead of a silent multi-minute wait. Apple-Intelligence runs the LLM on the OS (STT
  // only); the mock/Demo path downloads nothing. Each download frees its RAM before the
  // next, so we never hold two models at once (the 4 GB OOM rule).
  const backend = aiBackend();
  if (backend !== 'mock') {
    const needed: string[] = [];
    if (useModelStore.getState().sttEngine !== 'apple') needed.push(activeSttId()); // Apple Speech needs no download
    if (backend === 'executorch') needed.push(activeLlmId());
    const missing = needed.filter((mid) => !ai.models.isReady(mid));
    if (missing.length) {
      opts.onPhase?.('downloading');
      try {
        // Aggregate progress across the (1–2) missing models into one monotonic 0–100 bar,
        // so it never visibly resets between the Whisper and LLM downloads.
        for (let i = 0; i < missing.length; i++) {
          await ai.models.download(missing[i], ({ pct }) =>
            opts.onProgress?.(Math.round(((i + pct / 100) / missing.length) * 100)),
          );
        }
      } catch {
        // No audio retention even on a failed setup; raise a download-specific error so the
        // UI doesn't say "couldn't save" (nothing was saved — the models didn't download).
        deleteRecording(opts.audioPath);
        throw new ModelDownloadError();
      }
    }
  }

  opts.onPhase?.('transcribing');
  await sleep(pace);
  const { text, durationSec } = await ai.stt.transcribe(opts.audioPath, { language: opts.language });
  // No audio retention: drop the temp recording the moment transcription is done.
  deleteRecording(opts.audioPath);

  // The LLM pass is best-effort: if the model refuses (Apple guardrail), errors, or is
  // unavailable, save the transcript with NO summary — the user can re-summarize later
  // from Dream Detail. Whatever succeeded before a throw is kept.
  opts.onPhase?.('summarizing');
  await sleep(pace);
  let title = fallbackTitle(text);
  let summary = '';
  let tags: TagDraft[] = [];
  let memories: MemoryUpsert[] = [];
  try {
    const s = await ai.llm.summarize(text);
    if (s.title) title = s.title;
    summary = s.summary;
    opts.onPhase?.('reflecting');
    await sleep(pace);
    tags = await ai.llm.extractTags(text);
    memories = await ai.llm.extractMemories({ title, transcript: text }, []);
  } catch {
    // keep the fallback title + empty summary/tags/memories
  }

  opts.onPhase?.('saving');
  await sleep(pace);
  await insertDream({
    id,
    createdAt: now,
    recordedAt: now,
    title,
    transcript: text,
    summary,
    audioDurationSec: opts.measuredDurationSec ?? durationSec,
    language: opts.language,
    status: 'ready',
  });
  await linkTagsAndMemories(id, tags, memories, now);
  // Best-effort from here: the dream is already persisted, so an embedding/insight hiccup
  // must NOT surface as "couldn't save". It just means this dream isn't in RAG/the report
  // until the next capture.
  //
  // One model resident at a time on 4 GB devices (BRIEF §8): the LLM is still hot from the
  // summarize stage, so refresh the rolling report now, THEN free the LLM, THEN load the
  // embedder for RAG. Indexing before unload would put the embedder on top of the ~700 MB
  // LLM and can OOM-kill an A13 (audit finding).
  await refreshRecentTopics({ now, ai }).catch(() => undefined);
  await ai.llm.unload();
  await ai.rag.index(id, text).catch(() => undefined);
  return id;
}
