// First-run state. The root layout routes to onboarding until `complete`.
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { mmkvJSONStorage } from './storage';

interface OnboardingState {
  complete: boolean;
  finish: () => void;
  reset: () => void;
}

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      complete: false,
      finish: () => set({ complete: true }),
      reset: () => set({ complete: false }),
    }),
    { name: 'onboarding', storage: createJSONStorage(() => mmkvJSONStorage) },
  ),
);
