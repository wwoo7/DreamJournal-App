// Real speech-to-text via whisper.rn. Phase: load model → transcribe one file → release
// (frees RAM before the LLM stage loads, per the brief's 4 GB rule). The temp 16 kHz
// audio file is deleted by the caller after this resolves. Duration here is a fallback —
// enrichDream prefers the recorder's measured duration.
import { initWhisper, type WhisperContext } from 'whisper.rn';

import { activeSttId } from '@/ai/activeModels';
import type { DownloadProgress, SpeechLanguage, SpeechToText } from '@/ai/types';

import { downloadWhisperModel, whisperModelPath } from './modelFiles';

export class WhisperSTT implements SpeechToText {
  async ensureModel(id: string, onProgress?: DownloadProgress): Promise<void> {
    const total = id === 'ggml-small-q5_1' ? 163_000_000 : 574_000_000;
    await downloadWhisperModel(id, (pct) =>
      onProgress?.({ id, received: Math.round((total * pct) / 100), total, pct }),
    );
  }

  async transcribe(
    audioPath: string,
    opts: { language: SpeechLanguage },
  ): Promise<{ text: string; durationSec: number }> {
    // Manual override (model manager "Activate") else the RAM auto-pick — small (163 MB) on
    // 4 GB devices, large-v3-turbo elsewhere. Must match what onboarding/enrich downloaded.
    const id = activeSttId();
    let path = await whisperModelPath(id);
    if (!path) {
      await this.ensureModel(id);
      path = await whisperModelPath(id);
    }
    if (!path) throw new Error('whisper model unavailable');

    let ctx: WhisperContext | null = null;
    try {
      ctx = await initWhisper({ filePath: path, useGpu: true, useCoreMLIos: false });
      const { promise } = ctx.transcribe(audioPath, { language: opts.language, maxThreads: 4 });
      const r = await promise;
      const last = r.segments.at(-1);
      const durationSec = last ? Math.round(last.t1 / 100) : 0; // t1 is centiseconds
      return { text: r.result.trim(), durationSec };
    } finally {
      // Free Whisper's memory BEFORE the executorch LLM loads (never both resident).
      if (ctx) await ctx.release();
    }
  }
}
