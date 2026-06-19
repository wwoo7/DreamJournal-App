// Speech-to-text that dispatches to the user-selected engine at call time (whisper.rn or
// Apple's on-device Speech framework). Reading the preference per-call means switching it
// in Settings takes effect immediately, even though getAI() memoizes the suite.
import { useModelStore } from '@/store/useModelStore';

import { AppleSTT } from './apple/appleSTT';
import { WhisperSTT } from './real/whisperSTT';
import type { DownloadProgress, SpeechLanguage, SpeechToText } from './types';

export class DispatchSTT implements SpeechToText {
  private whisper = new WhisperSTT();
  private apple = new AppleSTT();

  private pick(): SpeechToText {
    return useModelStore.getState().sttEngine === 'apple' ? this.apple : this.whisper;
  }

  ensureModel(id: string, onProgress?: DownloadProgress): Promise<void> {
    return this.pick().ensureModel(id, onProgress);
  }

  transcribe(audioPath: string, opts: { language: SpeechLanguage }) {
    return this.pick().transcribe(audioPath, opts);
  }
}
