// Audio recorder contract — the Record screen depends on this, never on expo-audio.
// On device the real impl records a temp 16 kHz mono file and reads mic metering;
// on the simulator / in tests a deterministic mock drives the waveform + timer.
export interface Recorder {
  start(): void;
  /** Elapsed time in ms since start (0 if not started). */
  elapsedMs(): number;
  /** Current normalized amplitude 0..1 for the live waveform. */
  amplitude(): number;
  /** Stop and return the temp audio handle (deleted after transcription). Async because
   *  the real expo-audio recorder finalizes the file on stop. */
  stop(): Promise<{ uri: string; durationSec: number }>;
}
