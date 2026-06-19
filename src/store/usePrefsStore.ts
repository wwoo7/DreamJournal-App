// App preferences (appearance + language). Theme drives the runtime palette
// (see src/design/theme). Stored inputs only — never derived values.
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { ThemeId } from '@/design/tokens';

import { mmkvJSONStorage } from './storage';

interface PrefsState {
  appLanguage: 'en';
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
}

export const usePrefsStore = create<PrefsState>()(
  persist(
    (set) => ({
      appLanguage: 'en',
      theme: 'vibrant',
      setTheme: (theme) => set({ theme }),
    }),
    { name: 'prefs', storage: createJSONStorage(() => mmkvJSONStorage) },
  ),
);
