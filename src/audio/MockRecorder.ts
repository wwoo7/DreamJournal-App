// Deterministic recorder for the simulator/tests — no real mic. Amplitude is a
// lively synthetic function of elapsed time so the waveform animates; stop returns
// a mock temp-file handle. The clock is injectable for deterministic tests.
import type { Recorder } from './types';

// Lively layered motion so the waveform visibly animates on the simulator (which
// has no mic). The real expo-audio recorder feeds actual mic metering on device.
export function syntheticAmplitude(ms: number): number {
  const t = ms / 1000;
  const base = 0.4 + 0.32 * Math.abs(Math.sin(t * 5));
  const f1 = 0.2 * Math.sin(t * 17);
  const f2 = 0.12 * Math.sin(t * 31 + 1.3);
  return Math.min(1, Math.max(0.05, base + f1 + f2));
}

export class MockRecorder implements Recorder {
  private startedAt = 0;

  constructor(private readonly now: () => number = () => Date.now()) {}

  start(): void {
    this.startedAt = this.now();
  }

  elapsedMs(): number {
    return this.startedAt ? this.now() - this.startedAt : 0;
  }

  amplitude(): number {
    return syntheticAmplitude(this.elapsedMs());
  }

  async stop(): Promise<{ uri: string; durationSec: number }> {
    const durationSec = Math.round(this.elapsedMs() / 1000);
    this.startedAt = 0;
    return { uri: 'mock://capture.m4a', durationSec };
  }
}
