// On-device model state: which STT/LLM models are downloaded and the LLM tier.
// 'auto' resolves to a concrete tier by device RAM (see engines/models).
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { mmkvJSONStorage } from './storage';

export type ModelTier = 'balanced' | 'deep' | 'auto';
/** Speech-to-text engine: downloaded whisper.rn, or Apple's built-in Speech (iOS 26+). */
export type SttEngine = 'whisper' | 'apple';

interface ModelState {
  selectedModelTier: ModelTier;
  sttEngine: SttEngine;
  /** Manually-activated model ids that override the RAM auto-pick (undefined = auto). */
  activeStt?: string;
  activeLlm?: string;
  downloadedModels: string[];
  setTier: (tier: ModelTier) => void;
  setSttEngine: (engine: SttEngine) => void;
  setActiveStt: (id: string | undefined) => void;
  setActiveLlm: (id: string | undefined) => void;
  markDownloaded: (id: string) => void;
  unmarkDownloaded: (id: string) => void;
  reset: () => void;
}

const DEFAULTS = {
  // Default to the lighter Balanced LLM (LFM2.5 ~1.2 GB) on the executorch fallback path —
  // much smaller than Deep/Qwen3 (~2.5 GB). Apple-Intelligence devices ignore this (no
  // download). Users can still pick Deep/Auto in Settings.
  selectedModelTier: 'balanced' as ModelTier,
  // The STT model id is chosen by device RAM at use time (engines/pickSttModel), not stored.
  sttEngine: 'whisper' as SttEngine,
  activeStt: undefined as string | undefined,
  activeLlm: undefined as string | undefined,
  downloadedModels: [] as string[],
};

export const useModelStore = create<ModelState>()(
  persist(
    (set, get) => ({
      ...DEFAULTS,
      setTier: (selectedModelTier) => set({ selectedModelTier }),
      setSttEngine: (sttEngine) => set({ sttEngine }),
      setActiveStt: (activeStt) => set({ activeStt }),
      setActiveLlm: (activeLlm) => set({ activeLlm }),
      markDownloaded: (id) =>
        set({ downloadedModels: Array.from(new Set([...get().downloadedModels, id])) }),
      unmarkDownloaded: (id) =>
        set({ downloadedModels: get().downloadedModels.filter((m) => m !== id) }),
      reset: () => set(DEFAULTS),
    }),
    { name: 'models', storage: createJSONStorage(() => mmkvJSONStorage) },
  ),
);
