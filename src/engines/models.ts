// On-device LLM tier resolution. 'auto' picks by device RAM (BRIEF §8: LFM2.5 on
// ≤4 GB / iPhone 13 mini, Qwen3 on 8 GB+ / iPhone 16 Pro); an explicit Settings
// choice wins. Pure — the device RAM is read by the caller (expo-device).
import type { ModelTier } from '@/store/useModelStore';

export type ResolvedTier = 'balanced' | 'deep';

export function pickModelTier(ramGB: number, override: ModelTier): ResolvedTier {
  if (override === 'balanced' || override === 'deep') return override;
  return ramGB >= 8 ? 'deep' : 'balanced';
}

/** The concrete LLM each tier maps to (download id + the Settings/onboarding label). */
export const TIER_MODEL: Record<ResolvedTier, { id: string; label: string }> = {
  balanced: { id: 'LFM2_5_1_2B_INSTRUCT', label: 'Balanced' },
  deep: { id: 'QWEN3_4B', label: 'Deep Analysis' },
};

// Devices below this RAM (GB) get the lighter, smaller-download models: 4 GB phones
// (iPhone 11/13/SE, reported as ~4.29 GB) fall under; 6 GB+ (iPhone 14/15, 8 GB Pros,
// most Android) stay on the full-accuracy models. The cutoff at 5 cleanly separates 4 GB
// from 6 GB (~6.4 GB). A13-class hardware can't hold whisper-large + the fp16 LFM2.5
// without the OS jetsam-killing the app mid-capture — that's the on-device crash.
export const LOW_RAM_GB = 5;

/** Whisper STT model id by device RAM — small (163 MB, far faster on an A13) on low-RAM
 *  devices, large-v3-turbo (574 MB, higher accuracy) otherwise. */
export function pickSttModel(ramGB: number): string {
  return ramGB < LOW_RAM_GB ? 'ggml-small-q5_1' : 'ggml-large-v3-turbo-q5_0';
}

/** The executorch LLM download id for a device's RAM + tier. Low-RAM devices get the
 *  QUANTIZED build (≈half the disk + RAM) so a 4 GB phone isn't jetsam-killed loading the
 *  model — the actual cause of the crash during summarize. */
export function resolveLlmId(ramGB: number, override: ModelTier): string {
  // 4 GB devices (iPhone 11/13) only fit the tiny 350M LLM — even the quantized 1.2B
  // jetsam-OOMs at load (signal 9). Ignore a 'deep' override here; it can't run safely.
  if (ramGB < LOW_RAM_GB) return 'LFM2_5_350M_QUANTIZED';
  return TIER_MODEL[pickModelTier(ramGB, override)].id;
}
