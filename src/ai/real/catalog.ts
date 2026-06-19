// The on-device model catalog (ids match what onboarding/Settings/engines already use)
// + the executorch model-source constants. Ids are stable across mock and real so the
// existing download/Settings UI works unchanged.
import {
  ALL_MINILM_L6_V2,
  LFM2_5_350M_QUANTIZED,
  LFM2_5_1_2B_INSTRUCT,
  LFM2_5_1_2B_INSTRUCT_QUANTIZED,
  QWEN3_4B,
} from 'react-native-executorch';

import type { ModelInfo } from '@/ai/types';

/** Whisper GGML models — downloaded as raw files from HuggingFace at runtime. */
export const WHISPER_FILES: Record<string, { file: string; url: string }> = {
  'ggml-large-v3-turbo-q5_0': {
    file: 'ggml-large-v3-turbo-q5_0.bin',
    url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo-q5_0.bin',
  },
  'ggml-small-q5_1': {
    file: 'ggml-small-q5_1.bin',
    url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small-q5_1.bin',
  },
};

/** executorch LLM ids → the library's named-source constant (it downloads .pte + tokenizer). */
export const LLM_SOURCES = {
  LFM2_5_350M_QUANTIZED,
  LFM2_5_1_2B_INSTRUCT,
  LFM2_5_1_2B_INSTRUCT_QUANTIZED,
  QWEN3_4B,
} as const;

export type LlmId = keyof typeof LLM_SOURCES;

/** Every executorch model id → its source object (the .pte + tokenizer URLs). Used to
 *  resolve the on-disk files for deletion / existence checks (the embedder included, so
 *  the management UI can see + reclaim it even though RAG loads it out-of-band). */
export const EXECUTORCH_SOURCES = {
  ...LLM_SOURCES,
  'all-MiniLM-L6-v2': ALL_MINILM_L6_V2,
} as const;

/** The HuggingFace card for each model (the management UI's "open model card"). */
export const MODEL_CARDS: Record<string, string> = {
  'ggml-large-v3-turbo-q5_0': 'https://huggingface.co/ggerganov/whisper.cpp',
  'ggml-small-q5_1': 'https://huggingface.co/ggerganov/whisper.cpp',
  LFM2_5_350M_QUANTIZED: 'https://huggingface.co/LiquidAI/LFM2-350M',
  LFM2_5_1_2B_INSTRUCT: 'https://huggingface.co/LiquidAI/LFM2-1.2B',
  LFM2_5_1_2B_INSTRUCT_QUANTIZED: 'https://huggingface.co/LiquidAI/LFM2-1.2B',
  QWEN3_4B: 'https://huggingface.co/Qwen/Qwen3-4B',
  'all-MiniLM-L6-v2': 'https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2',
};

/** The URL strings (model + tokenizers) for an executorch source object. */
export function executorchSourceUrls(id: string): string[] {
  const src = EXECUTORCH_SOURCES[id as keyof typeof EXECUTORCH_SOURCES] as
    | { modelSource?: unknown; tokenizerSource?: unknown; tokenizerConfigSource?: unknown }
    | undefined;
  if (!src) return [];
  return [src.modelSource, src.tokenizerSource, src.tokenizerConfigSource].filter(
    (u): u is string => typeof u === 'string',
  );
}

// recommendedMinRamGB doubles as the "too large for this device" gate in the model manager.
// The 1.2B/large models jetsam-OOM a 4 GB device (signal 9), so they need ≥6 GB; the 350M
// LLM + small Whisper are the only safe on-device models for 4 GB (iPhone 11/13).
export const REAL_MODELS: ModelInfo[] = [
  { id: 'ggml-large-v3-turbo-q5_0', kind: 'stt', label: 'High Accuracy · Whisper large-v3-turbo', approxSizeMB: 574, recommendedMinRamGB: 6 },
  { id: 'ggml-small-q5_1', kind: 'stt', label: 'Storage Saver · Whisper small', approxSizeMB: 163, recommendedMinRamGB: 3 },
  { id: 'LFM2_5_350M_QUANTIZED', kind: 'llm', label: 'Compact · LFM2.5 350M (quantized)', approxSizeMB: 250, recommendedMinRamGB: 3 },
  { id: 'LFM2_5_1_2B_INSTRUCT', kind: 'llm', label: 'Balanced · LFM2.5 1.2B', approxSizeMB: 1200, recommendedMinRamGB: 6 },
  { id: 'LFM2_5_1_2B_INSTRUCT_QUANTIZED', kind: 'llm', label: 'Balanced · LFM2.5 1.2B (quantized)', approxSizeMB: 700, recommendedMinRamGB: 6 },
  { id: 'QWEN3_4B', kind: 'llm', label: 'Deep Analysis · Qwen3 4B', approxSizeMB: 2500, recommendedMinRamGB: 8 },
  { id: 'all-MiniLM-L6-v2', kind: 'embedding', label: 'Embeddings · all-MiniLM-L6-v2', approxSizeMB: 90, recommendedMinRamGB: 3 },
];
