// Resolves the STT/LLM model ids the capture pipeline actually loads. A manual override
// (set in the model manager via "Activate") wins; otherwise the RAM-aware auto-pick. Used
// by whisperSTT, executorchLLM, enrichDream and the model manager so download == load.
import * as Device from 'expo-device';

import { pickSttModel, resolveLlmId } from '@/engines';
import { useModelStore } from '@/store/useModelStore';

const ramGB = () => (Device.totalMemory ?? 8e9) / 1e9;

// A manual override (model manager "Activate") is the user's explicit, warned choice and is
// always respected; with no override the auto-pick keeps a fresh device safe.

/** The whisper model id to load (manual override, else RAM auto-pick). */
export function activeSttId(): string {
  const s = useModelStore.getState();
  return s.activeStt ?? pickSttModel(ramGB());
}

/** The executorch LLM id to load (manual override, else RAM + tier auto-pick). */
export function activeLlmId(): string {
  const s = useModelStore.getState();
  return s.activeLlm ?? resolveLlmId(ramGB(), s.selectedModelTier);
}
