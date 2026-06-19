// Real recorder via expo-audio. Captures a 16 kHz mono WAV (LPCM) temp file — the
// no-resample path whisper.cpp wants — and exposes live metering for the waveform. The
// temp file is deleted after transcription (see deleteRecording). Mic permission is
// ensured here (and at onboarding).
import {
  AudioModule,
  AudioQuality,
  IOSOutputFormat,
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  type AudioRecorder,
  type RecordingOptions,
} from 'expo-audio';

import type { Recorder } from '../types';

const WHISPER_OPTIONS: Partial<RecordingOptions> = {
  extension: '.wav',
  sampleRate: 16000,
  numberOfChannels: 1,
  bitRate: 256000,
  isMeteringEnabled: true,
  ios: {
    outputFormat: IOSOutputFormat.LINEARPCM,
    audioQuality: AudioQuality.HIGH,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
};

/** Ensure mic permission (prompts once). Returns false → caller shows the denied state. */
export async function ensureMicPermission(): Promise<boolean> {
  const current = await getRecordingPermissionsAsync();
  if (current.granted) return true;
  return (await requestRecordingPermissionsAsync()).granted;
}

export class ExpoRecorder implements Recorder {
  private rec: AudioRecorder | null = null;
  private startedAt = 0;

  start(): void {
    this.startedAt = Date.now();
    void this.begin();
  }

  private async begin(): Promise<void> {
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    // The AudioRecorder value constructor lives on the native AudioModule; the bare
    // `AudioRecorder` export is type-only (the public API creates it via useAudioRecorder).
    // eslint-disable-next-line import/namespace -- AudioRecorder is a runtime member of the native AudioModule, not a static export
    const rec = new AudioModule.AudioRecorder(WHISPER_OPTIONS);
    this.rec = rec;
    await rec.prepareToRecordAsync();
    rec.record();
  }

  elapsedMs(): number {
    return this.startedAt ? Date.now() - this.startedAt : 0;
  }

  amplitude(): number {
    const metering = this.rec?.getStatus().metering; // dBFS (~ -160..0), undefined/NaN until warmed up
    // Guard NaN explicitly — Math.max/min propagate NaN, which would crash the SVG waveform.
    if (metering == null || !Number.isFinite(metering)) return 0.3;
    return Math.min(1, Math.max(0.05, (metering + 60) / 60));
  }

  async stop(): Promise<{ uri: string; durationSec: number }> {
    const rec = this.rec;
    this.startedAt = 0;
    this.rec = null;
    if (!rec) return { uri: '', durationSec: 0 };
    await rec.stop();
    return {
      uri: rec.uri ?? '',
      durationSec: Math.round(rec.getStatus().durationMillis / 1000),
    };
  }
}
