// Recorder accessor + a React hook adapting it to screen state. On a real device build
// this is the expo-audio recorder; the simulator, tests, and Demo mode get the
// deterministic mock (selected the same way as getAI()).
import { File } from 'expo-file-system';
import { useCallback, useEffect, useRef, useState } from 'react';

import { isRealAvailable } from '@/ai/real';
import { isDemoMode } from '@/store/useDemoStore';

import { MockRecorder } from './MockRecorder';
import { ExpoRecorder, ensureMicPermission as ensureRealMic } from './real/expoRecorder';
import type { Recorder } from './types';

const BAR_COUNT = 42;

export function getRecorder(): Recorder {
  if (!isDemoMode() && isRealAvailable()) return new ExpoRecorder();
  return new MockRecorder();
}

/** Ask for mic permission (real device) / always-granted on the mock. */
export async function ensureMicPermission(): Promise<boolean> {
  if (isDemoMode() || !isRealAvailable()) return true;
  return ensureRealMic();
}

/** Delete a temp recording after transcription (no audio retention). No-op for the mock. */
export function deleteRecording(uri: string): void {
  if (!uri.startsWith('file://')) return;
  const f = new File(uri);
  if (f.exists) f.delete();
}

export function useRecorder() {
  const recorder = useRef<Recorder>(getRecorder()).current;
  const [elapsedSec, setElapsedSec] = useState(0);
  const [amplitudes, setAmplitudes] = useState<number[]>([]);

  useEffect(() => {
    recorder.start();
    const id = setInterval(() => {
      setElapsedSec(Math.floor(recorder.elapsedMs() / 1000));
      setAmplitudes((prev) => [...prev, recorder.amplitude()].slice(-BAR_COUNT));
    }, 90);
    return () => clearInterval(id);
  }, [recorder]);

  const stop = useCallback(() => recorder.stop(), [recorder]);
  return { elapsedSec, amplitudes, stop };
}

export type { Recorder } from './types';
