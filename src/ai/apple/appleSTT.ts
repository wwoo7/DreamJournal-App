// On-device speech-to-text via Apple's Speech framework (SFSpeechRecognizer, exposed by
// expo-speech-recognition). Works on iOS 13+ — including the A13 (iPhone 11) — and runs
// out-of-process in the system speech daemon, so it doesn't count against the app's memory
// budget (frees headroom for the LLM on 4 GB devices). Selectable as the "Apple Dictation"
// STT engine. Transcribes the recorded file directly (no model download, no in-app load).
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';
import { Platform } from 'react-native';

import type { DownloadProgress, SpeechLanguage, SpeechToText } from '@/ai/types';

// SFSpeechRecognizer needs a concrete BCP-47 locale (set Spoken Language in Settings).
const LOCALE: Record<SpeechLanguage, string> = { en: 'en-US', ko: 'ko-KR' };

/** SFSpeechRecognizer is available on all our iOS devices (iOS 13+), unlike the iOS-26
 *  SpeechTranscriber which needs A17+. */
export function appleSttAvailable(_locale = 'en-US'): boolean {
  return Platform.OS === 'ios';
}

export class AppleSTT implements SpeechToText {
  // Nothing to download — the OS provides the recognizer; iOS manages the on-device locale
  // model (fetched on first use).
  async ensureModel(_id: string, _onProgress?: DownloadProgress): Promise<void> {}

  async transcribe(
    audioPath: string,
    opts: { language: SpeechLanguage },
  ): Promise<{ text: string; durationSec: number }> {
    const lang = LOCALE[opts.language] ?? 'en-US';
    const perm = await ExpoSpeechRecognitionModule.requestSpeechRecognizerPermissionsAsync();
    if (!perm.granted) throw new Error('Speech recognition permission denied');

    return new Promise<{ text: string; durationSec: number }>((resolve, reject) => {
      const finals: string[] = [];
      let interim = '';
      const subs: { remove: () => void }[] = [];
      const cleanup = () => subs.forEach((s) => s.remove());

      subs.push(
        ExpoSpeechRecognitionModule.addListener('result', (e) => {
          const t = e.results?.[0]?.transcript ?? '';
          if (e.isFinal) finals.push(t);
          else interim = t;
        }),
        ExpoSpeechRecognitionModule.addListener('end', () => {
          cleanup();
          resolve({ text: (finals.join(' ').trim() || interim.trim()), durationSec: 0 });
        }),
        ExpoSpeechRecognitionModule.addListener('error', (e) => {
          cleanup();
          reject(new Error(`Apple dictation failed: ${e.error ?? ''} ${e.message ?? ''}`.trim()));
        }),
      );

      ExpoSpeechRecognitionModule.start({
        lang,
        audioSource: { uri: audioPath, audioChannels: 1, sampleRate: 16000 },
        requiresOnDeviceRecognition: true,
        interimResults: false,
        continuous: true,
      });
    });
  }
}
