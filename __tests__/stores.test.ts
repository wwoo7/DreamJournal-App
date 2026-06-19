import { describe, expect, it } from '@jest/globals';

import { useModelStore } from '@/store/useModelStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { useProfileStore } from '@/store/useProfileStore';
import { usePrefsStore } from '@/store/usePrefsStore';

describe('singleton stores', () => {
  it('prefs default to vibrant and update on setTheme', () => {
    expect(usePrefsStore.getState().theme).toBe('vibrant');
    usePrefsStore.getState().setTheme('dusk');
    expect(usePrefsStore.getState().theme).toBe('dusk');
  });

  it('profile patches fields via update', () => {
    useProfileStore.getState().update({ name: 'Jessica', age: 33, sex: 'female' });
    const p = useProfileStore.getState();
    expect(p.name).toBe('Jessica');
    expect(p.age).toBe(33);
    expect(p.sex).toBe('female');
  });

  it('onboarding finishes', () => {
    expect(useOnboardingStore.getState().complete).toBe(false);
    useOnboardingStore.getState().finish();
    expect(useOnboardingStore.getState().complete).toBe(true);
  });

  it('models dedupe downloaded ids', () => {
    const m = useModelStore.getState();
    m.markDownloaded('a');
    m.markDownloaded('a');
    m.markDownloaded('b');
    expect(useModelStore.getState().downloadedModels).toEqual(['a', 'b']);
  });
});
