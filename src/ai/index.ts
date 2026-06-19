// AI suite accessor + backend selection ladder:
//   Demo mode                         → deterministic mock (seeded data, no models)
//   Apple Intelligence available      → Apple Foundation Models (iOS 26+, zero download)
//   executorch native linked          → whisper.rn + executorch (downloaded models)
//   otherwise (simulator/Expo Go/test)→ mock
// Each suite is memoized independently so switching backends/Demo mode swaps cleanly.
import { isDemoMode } from '@/store/useDemoStore';

import { createAppleAI } from './apple';
import { appleAIAvailable } from './apple/availability';
import { createMockAI } from './mock/MockManager';
import { createRealAI, isRealAvailable } from './real';
import type { AISuite } from './types';

export type AIBackend = 'apple' | 'executorch' | 'mock';

let mockSuite: AISuite | null = null;
let appleSuite: AISuite | null = null;
let realSuite: AISuite | null = null;

/** Which backend getAI() resolves to right now (drives onboarding download + Settings copy). */
export function aiBackend(): AIBackend {
  if (isDemoMode()) return 'mock';
  if (appleAIAvailable()) return 'apple';
  if (isRealAvailable()) return 'executorch';
  return 'mock';
}

export function getAI(): AISuite {
  switch (aiBackend()) {
    case 'apple':
      return (appleSuite ??= createAppleAI());
    case 'executorch':
      return (realSuite ??= createRealAI());
    default:
      return (mockSuite ??= createMockAI());
  }
}

export * from './types';
