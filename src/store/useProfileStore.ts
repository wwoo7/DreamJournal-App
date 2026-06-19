// The user profile captured at onboarding and edited in Settings. These are the
// exact inputs the engines need (name → greeting, spokenLanguage → STT).
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { mmkvJSONStorage } from './storage';

export type Sex = 'female' | 'male' | 'other' | 'unspecified';
// Speech is transcribed with a concrete locale — auto-detect only works on whisper-large
// (it's wrong on whisper-small and unsupported by Apple Dictation), so there is no "auto".
export type SpokenLanguage = 'en' | 'ko';

/** Best concrete default from the device locale (Korean phone → ko, else English). */
export function defaultSpokenLanguage(): SpokenLanguage {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale.toLowerCase().startsWith('ko')
      ? 'ko'
      : 'en';
  } catch {
    return 'en';
  }
}

export interface Profile {
  name: string;
  age: number | null;
  sex: Sex;
  spokenLanguage: SpokenLanguage;
}

interface ProfileState extends Profile {
  update: (patch: Partial<Profile>) => void;
  reset: () => void;
}

const EMPTY: Profile = {
  name: '',
  age: null,
  sex: 'unspecified',
  spokenLanguage: defaultSpokenLanguage(),
};

export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      ...EMPTY,
      update: (patch) => set(patch),
      reset: () => set(EMPTY),
    }),
    {
      name: 'profile',
      storage: createJSONStorage(() => mmkvJSONStorage),
      // v1: the removed "auto" spoken-language (and any stray value) collapses to a
      // concrete locale so existing journals keep transcribing correctly.
      version: 1,
      migrate: (persisted): ProfileState => {
        const p = persisted as ProfileState;
        if (p && p.spokenLanguage !== 'en' && p.spokenLanguage !== 'ko') {
          p.spokenLanguage = defaultSpokenLanguage();
        }
        return p;
      },
    },
  ),
);
