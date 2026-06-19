import * as Device from 'expo-device';
import { router } from 'expo-router';
import { Alert, Share } from 'react-native';

import { getAI } from '@/ai';
import { seedDemo } from '@/ai/seedDemo';
import { dumpAll, wipeAll } from '@/db/repo';
import tokens, { type ThemeId } from '@/design/tokens';
import { usePalette } from '@/design/theme';
import { pickModelTier, TIER_MODEL } from '@/engines';
import { useDemoStore } from '@/store/useDemoStore';
import { useModelStore, type ModelTier } from '@/store/useModelStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { useProfileStore } from '@/store/useProfileStore';
import { usePrefsStore } from '@/store/usePrefsStore';
import { SettingsView } from '@/screens/SettingsView';

const THEME_ORDER: ThemeId[] = ['vibrant', 'calm', 'dusk'];
const TIER_LABEL: Record<ModelTier, string> = {
  balanced: 'Balanced',
  deep: 'Deep Analysis',
  auto: 'Auto',
};

export default function SettingsScreen() {
  const theme = usePrefsStore((s) => s.theme);
  const setTheme = usePrefsStore((s) => s.setTheme);
  const palette = usePalette();
  const { name, age, sex, spokenLanguage, update } = useProfileStore();
  const modelTier = useModelStore((s) => s.selectedModelTier);
  const setTier = useModelStore((s) => s.setTier);
  const downloaded = useModelStore((s) => s.downloadedModels);
  const demoMode = useDemoStore((s) => s.enabled);

  const ramGB = (Device.totalMemory ?? 8e9) / 1e9;
  const resolvedModel = TIER_MODEL[pickModelTier(ramGB, modelTier)].label;

  // What's actually on the device + how much space it takes (from the model catalog).
  const formatSize = (mb: number) => (mb >= 1000 ? `${(mb / 1000).toFixed(2)} GB` : `${mb} MB`);
  const catalog = getAI().models.list();
  const downloadedInfo = catalog.filter((m) => downloaded.includes(m.id));
  const storageUsed = formatSize(downloadedInfo.reduce((sum, m) => sum + m.approxSizeMB, 0));

  const editModel = () =>
    Alert.alert('Analysis Model', 'Balanced is lighter; Deep Analysis is more capable. Auto picks by device.', [
      { text: 'Balanced', onPress: () => setTier('balanced') },
      { text: 'Deep Analysis', onPress: () => setTier('deep') },
      { text: 'Auto', onPress: () => setTier('auto') },
      { text: 'Cancel', style: 'cancel' },
    ]);

  const manageModels = () => router.push('/models');

  const cycleTheme = () =>
    setTheme(THEME_ORDER[(THEME_ORDER.indexOf(theme) + 1) % THEME_ORDER.length]);

  const editName = () =>
    Alert.prompt('Name', undefined, (text) => update({ name: text.trim() }), 'plain-text', name);

  const editAge = () =>
    Alert.prompt(
      'Age',
      undefined,
      (text) => {
        const n = parseInt(text, 10);
        update({ age: Number.isFinite(n) ? n : null });
      },
      'plain-text',
      age != null ? String(age) : '',
    );

  const editSex = () =>
    Alert.alert('Sex', undefined, [
      { text: 'Female', onPress: () => update({ sex: 'female' }) },
      { text: 'Male', onPress: () => update({ sex: 'male' }) },
      { text: 'Other', onPress: () => update({ sex: 'other' }) },
      { text: 'Cancel', style: 'cancel' },
    ]);

  const editLanguage = () =>
    Alert.alert('Spoken Language', undefined, [
      { text: 'English', onPress: () => update({ spokenLanguage: 'en' }) },
      { text: 'Korean', onPress: () => update({ spokenLanguage: 'ko' }) },
      { text: 'Cancel', style: 'cancel' },
    ]);

  // Export the full on-device dataset as JSON via the system share sheet (offers
  // Copy / Save to Files / etc). TODO(scope:) attach a real .json file instead of
  // sharing the body — needs expo-file-system + expo-sharing (not in the agreed deps).
  const exportData = async () => {
    const collections = await dumpAll();
    const json = JSON.stringify(
      { exportedAt: new Date().toISOString(), profile: { name, age, sex, spokenLanguage }, ...collections },
      null,
      2,
    );
    await Share.share({ message: json });
  };

  // Demo mode: swap the whole journal between the seeded sample data + mock AI and the
  // real on-device one. Both directions wipe first so demo and real data never mix.
  const toggleDemo = () =>
    demoMode
      ? Alert.alert(
          'Exit Demo mode?',
          'This clears the sample data and returns to your private journal, starting fresh.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Exit',
              style: 'destructive',
              onPress: async () => {
                await getAI().rag.clear();
                await wipeAll();
                useDemoStore.getState().setEnabled(false);
                useProfileStore.getState().reset();
                useModelStore.getState().reset();
                useOnboardingStore.getState().reset();
                router.replace('/');
              },
            },
          ],
        )
      : Alert.alert(
          'Activate Demo mode?',
          "Loads a sample journal and switches to the offline demo AI (no model download needed). This replaces your current dreams.",
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Activate',
              onPress: async () => {
                await getAI().rag.clear();
                await wipeAll();
                useDemoStore.getState().setEnabled(true);
                await seedDemo();
                router.replace('/');
              },
            },
          ],
        );

  const deleteData = () =>
    Alert.alert(
      'Delete My Data?',
      'This permanently removes all your dreams and memories on this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await wipeAll();
            await getAI().rag.clear();
            useProfileStore.getState().reset();
            useModelStore.getState().reset();
          },
        },
      ],
    );

  return (
    <SettingsView
      appLanguage="English"
      themeName={tokens.themes[theme].name}
      swatchColors={[palette.moods.happy, palette.topics.money, palette.moods.nightmare]}
      profile={{ name, age, sex, spokenLanguage }}
      aiModel={{ tier: TIER_LABEL[modelTier], resolved: resolvedModel }}
      storageUsed={storageUsed}
      onEditModel={editModel}
      onManageModels={manageModels}
      onCycleTheme={cycleTheme}
      onEditName={editName}
      onEditAge={editAge}
      onEditSex={editSex}
      onEditLanguage={editLanguage}
      onExport={exportData}
      onDelete={deleteData}
      demoMode={demoMode}
      onToggleDemo={toggleDemo}
      onReplayOnboarding={
        __DEV__
          ? () => {
              useOnboardingStore.getState().reset();
              router.replace('/');
            }
          : undefined
      }
    />
  );
}
