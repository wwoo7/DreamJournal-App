// Demo mode. When ON, the app runs on the deterministic MOCK AI + the seeded sample
// journal (for demos / screenshots / offline pitches); when OFF (the default), it uses
// the real on-device models. Persisted so it survives relaunch. Toggled deep in
// Settings. getAI()/getRecorder() read this flag to pick the real vs. mock suite.
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { mmkvJSONStorage } from './storage';

interface DemoState {
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
}

export const useDemoStore = create<DemoState>()(
  persist(
    (set) => ({
      enabled: false,
      setEnabled: (enabled) => set({ enabled }),
    }),
    { name: 'demo', storage: createJSONStorage(() => mmkvJSONStorage) },
  ),
);

/** Non-hook read for the AI/recorder accessors (called outside React). */
export const isDemoMode = () => useDemoStore.getState().enabled;
