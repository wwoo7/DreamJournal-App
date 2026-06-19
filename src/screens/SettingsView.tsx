// Presentational Settings — General · Profile · Data. Values + handlers arrive as
// props so it renders deterministically in a snapshot.
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { CollapsingScreen, SettingsRow, ThemeSwatch, Txt } from '@/components';
import type { Sex, SpokenLanguage } from '@/store/useProfileStore';

const SEX_LABEL: Record<Sex, string> = {
  female: 'Female',
  male: 'Male',
  other: 'Other',
  unspecified: '—',
};
const LANG_LABEL: Record<SpokenLanguage, string> = { en: 'English', ko: 'Korean' };

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ marginTop: 20 }}>
      <Txt variant="headline" style={{ marginBottom: 2 }}>
        {title}
      </Txt>
      {children}
    </View>
  );
}

export interface SettingsViewProps {
  appLanguage: string;
  themeName: string;
  swatchColors: readonly string[];
  profile: { name: string; age: number | null; sex: Sex; spokenLanguage: SpokenLanguage };
  aiModel: { tier: string; resolved: string };
  storageUsed: string;
  onEditModel: () => void;
  onManageModels: () => void;
  onCycleTheme: () => void;
  onEditName: () => void;
  onEditAge: () => void;
  onEditSex: () => void;
  onEditLanguage: () => void;
  onExport: () => void;
  onDelete: () => void;
  /** Demo mode: swap to the seeded sample journal + mock AI, or back to the real one. */
  demoMode?: boolean;
  onToggleDemo?: () => void;
  /** Dev-only: re-run the first-launch onboarding (passed only when __DEV__). */
  onReplayOnboarding?: () => void;
}

export function SettingsView({
  appLanguage,
  themeName,
  swatchColors,
  profile,
  aiModel,
  storageUsed,
  onEditModel,
  onManageModels,
  onCycleTheme,
  onEditName,
  onEditAge,
  onEditSex,
  onEditLanguage,
  onExport,
  onDelete,
  demoMode,
  onToggleDemo,
  onReplayOnboarding,
}: SettingsViewProps) {
  return (
    <CollapsingScreen title="Settings" testID="settings-screen">
      <Section title="General">
        <SettingsRow label="App Language" value={appLanguage} />
        <SettingsRow
          label="Theme"
          onPress={onCycleTheme}
          testID="theme-row"
          right={
            <View className="flex-row items-center gap-2">
              <ThemeSwatch colors={swatchColors} />
              <Txt variant="callout" className="text-ink">
                {themeName}
              </Txt>
            </View>
          }
        />
      </Section>

      <Section title="Profile">
        <SettingsRow label="Name" value={profile.name || '—'} onPress={onEditName} testID="row-name" />
        <SettingsRow
          label="Age"
          value={profile.age != null ? String(profile.age) : '—'}
          onPress={onEditAge}
          testID="row-age"
        />
        <SettingsRow label="Sex" value={SEX_LABEL[profile.sex]} onPress={onEditSex} testID="row-sex" />
        <SettingsRow
          label="Spoken Language"
          value={LANG_LABEL[profile.spokenLanguage]}
          onPress={onEditLanguage}
          testID="row-language"
        />
      </Section>

      <Section title="AI">
        <SettingsRow
          label="Analysis Model"
          value={aiModel.tier === 'Auto' ? `Auto · ${aiModel.resolved}` : aiModel.resolved}
          onPress={onEditModel}
          testID="model-row"
        />
        <SettingsRow
          label="Manage models"
          value={storageUsed}
          onPress={onManageModels}
          testID="manage-models-row"
        />
      </Section>

      <Section title="Data">
        <SettingsRow label="Export My Data →" tone="action" onPress={onExport} testID="export-row" />
        <SettingsRow label="Delete My Data" tone="danger" onPress={onDelete} testID="delete-row" />
      </Section>

      {onToggleDemo ? (
        <Section title="Demo">
          <SettingsRow
            label={demoMode ? 'Demo mode active — tap to exit' : 'Activate Demo mode'}
            value={demoMode ? 'On' : undefined}
            tone="action"
            onPress={onToggleDemo}
            testID="demo-mode-row"
          />
        </Section>
      ) : null}

      {onReplayOnboarding ? (
        <Section title="Developer">
          <SettingsRow
            label="Replay onboarding"
            tone="action"
            onPress={onReplayOnboarding}
            testID="replay-onboarding-row"
          />
        </Section>
      ) : null}
    </CollapsingScreen>
  );
}
