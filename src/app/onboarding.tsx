import * as Device from 'expo-device';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { aiBackend, getAI } from '@/ai';
import { ensureMicPermission } from '@/audio';
import { GlassButton, ProgressBar, ThemeSwatch, Txt } from '@/components';
import tokens, { type ThemeId } from '@/design/tokens';
import { usePalette } from '@/design/theme';
import { pickSttModel, resolveLlmId } from '@/engines';
import { OnboardingView } from '@/screens/OnboardingView';
import { useModelStore } from '@/store/useModelStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { usePrefsStore } from '@/store/usePrefsStore';
import {
  defaultSpokenLanguage,
  useProfileStore,
  type Sex,
  type SpokenLanguage,
} from '@/store/useProfileStore';

const SEX_OPTIONS: { value: Sex; label: string }[] = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'other', label: 'Other' },
];
const LANG_OPTIONS: { value: SpokenLanguage; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'ko', label: 'Korean' },
];
const THEME_OPTIONS: ThemeId[] = ['vibrant', 'calm', 'dusk'];

function Segmented<T extends string>({
  options,
  value,
  onChange,
  palette,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  palette: ReturnType<typeof usePalette>;
}) {
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={o.label}
            testID={`opt-${o.value}`}
            style={{
              flex: 1,
              height: 44,
              borderRadius: 12,
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 1,
              borderColor: active ? palette.ink : palette.hairline,
              backgroundColor: active ? palette.tabActive : palette.card,
            }}
          >
            <Txt variant="callout" className="text-ink">
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

// Onboarding container — a 5-step first-run flow (welcome → profile → appearance →
// mic → model download). Captures exactly the inputs the app's engines need (name →
// greeting, spoken language → STT, theme, downloaded models), then marks onboarding
// complete and enters the app. The models download against the AI suite (mock on the
// simulator with real progress; whisper.rn / executorch on device).
export default function Onboarding() {
  const palette = usePalette();
  const theme = usePrefsStore((s) => s.theme);
  const setTheme = usePrefsStore((s) => s.setTheme);

  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [sex, setSex] = useState<Sex>('unspecified');
  const [spokenLanguage, setSpokenLanguage] = useState<SpokenLanguage>(defaultSpokenLanguage());
  const [micGranted, setMicGranted] = useState(false);

  // Apple Intelligence devices run the LLM/embeddings on the OS (no download) but still
  // use whisper.rn for speech-to-text — so download the STT model only. Other devices
  // download both STT + the executorch LLM.
  const appleAI = aiBackend() === 'apple';
  const ramGB = (Device.totalMemory ?? 8e9) / 1e9;
  // RAM-aware ids (small Whisper + quantized LLM on 4 GB devices) — must match what the
  // capture pipeline later loads. Honor the selected tier (defaults to Balanced).
  const sttId = pickSttModel(ramGB);
  const llmId = resolveLlmId(ramGB, useModelStore.getState().selectedModelTier);
  const models = getAI()
    .models.list()
    .filter((m) => m.id === sttId || (!appleAI && m.id === llmId));
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [downloadStarted, setDownloadStarted] = useState(false);
  const allReady = downloadStarted && models.every((m) => (progress[m.id] ?? 0) >= 100);

  const startDownload = async () => {
    setDownloadStarted(true);
    await activateKeepAwakeAsync('model-download'); // a multi-hundred-MB download can't survive auto-lock
    try {
      for (const m of models) {
        await getAI().models.download(m.id, ({ pct }) =>
          setProgress((p) => ({ ...p, [m.id]: pct })),
        );
        useModelStore.getState().markDownloaded(m.id);
      }
    } finally {
      deactivateKeepAwake('model-download');
    }
  };

  const finish = () => {
    useProfileStore.getState().update({
      name: name.trim(),
      age: age.trim() ? parseInt(age, 10) || null : null,
      sex,
      spokenLanguage,
    });
    useOnboardingStore.getState().finish();
    router.replace('/new');
  };

  const next = () => (step < 4 ? setStep(step + 1) : finish());

  const STEP = [
    {
      title: 'Dream Journal',
      subtitle:
        'Capture your dreams by voice the moment you wake. Everything is transcribed, summarized, and kept private on your device.',
      continueLabel: 'Get started',
      enabled: true,
    },
    {
      title: 'About you',
      subtitle: 'This personalizes your greeting and tunes speech recognition.',
      continueLabel: 'Continue',
      enabled: true,
    },
    {
      title: 'Choose a theme',
      subtitle: 'Three light palettes — change it anytime in Settings.',
      continueLabel: 'Continue',
      enabled: true,
    },
    {
      title: 'Microphone',
      subtitle:
        'Dream Journal records your voice to transcribe dreams. Recording stays on device and the audio is deleted right after transcription.',
      continueLabel: 'Continue',
      enabled: micGranted,
    },
    {
      title: 'Download model',
      subtitle: appleAI
        ? 'Your speech-to-text model runs offline on-device; dream analysis uses Apple Intelligence — no analysis-model download.'
        : 'Your speech-to-text and analysis models run fully offline, on this device.',
      continueLabel: 'Enter Dream Journal',
      enabled: allReady,
    },
  ][step];

  return (
    <OnboardingView
      step={step}
      stepCount={5}
      title={STEP.title}
      subtitle={STEP.subtitle}
      palette={palette}
      onBack={step > 0 ? () => setStep(step - 1) : undefined}
      onContinue={next}
      continueLabel={STEP.continueLabel}
      continueEnabled={STEP.enabled}
      testID="onboarding-screen"
    >
      {step === 1 ? (
        <View style={{ gap: 18 }}>
          <View style={{ gap: 8 }}>
            <Txt variant="label">Name</Txt>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              placeholderTextColor={palette.muted}
              testID="onb-name"
              style={inputStyle(palette)}
            />
          </View>
          <View style={{ gap: 8 }}>
            <Txt variant="label">Age</Txt>
            <TextInput
              value={age}
              onChangeText={setAge}
              placeholder="—"
              placeholderTextColor={palette.muted}
              keyboardType="number-pad"
              testID="onb-age"
              style={inputStyle(palette)}
            />
          </View>
          <View style={{ gap: 8 }}>
            <Txt variant="label">Sex</Txt>
            <Segmented options={SEX_OPTIONS} value={sex} onChange={setSex} palette={palette} />
          </View>
          <View style={{ gap: 8 }}>
            <Txt variant="label">Spoken language</Txt>
            <Segmented
              options={LANG_OPTIONS}
              value={spokenLanguage}
              onChange={setSpokenLanguage}
              palette={palette}
            />
          </View>
        </View>
      ) : step === 2 ? (
        <View style={{ gap: 12 }}>
          {THEME_OPTIONS.map((id) => {
            const p = tokens.themes[id];
            const active = id === theme;
            return (
              <Pressable
                key={id}
                onPress={() => setTheme(id)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${p.name} theme`}
                testID={`theme-${id}`}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 14,
                  padding: 16,
                  borderRadius: 16,
                  borderWidth: active ? 2 : 1,
                  borderColor: active ? palette.ink : palette.hairline,
                  backgroundColor: palette.card,
                }}
              >
                <ThemeSwatch colors={[p.moods.happy, p.topics.money, p.moods.nightmare]} />
                <Txt variant="body" className="text-ink">
                  {p.name}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      ) : step === 3 ? (
        <View style={{ alignItems: 'center', marginTop: 20, gap: 18 }}>
          <View
            style={{
              width: 96,
              height: 96,
              borderRadius: 48,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: micGranted ? palette.tabActive : palette.card,
              borderWidth: 1,
              borderColor: palette.hairline,
            }}
          >
            <Txt style={{ fontSize: 34 }}>{micGranted ? '✓' : '🎙'}</Txt>
          </View>
          <GlassButton
            onPress={async () => setMicGranted(await ensureMicPermission())}
            accessibilityLabel="Allow microphone"
            testID="onb-mic"
            disabled={micGranted}
            radius={999}
            style={{ paddingHorizontal: 24, paddingVertical: 14 }}
          >
            <Txt variant="callout" className="text-ink">
              {micGranted ? 'Microphone enabled' : 'Allow microphone'}
            </Txt>
          </GlassButton>
        </View>
      ) : step === 4 ? (
        <View style={{ gap: 16 }}>
          {models.map((m) => {
            const pct = progress[m.id] ?? 0;
            const done = pct >= 100;
            return (
              <View key={m.id} style={{ gap: 8 }} testID={`dl-${m.id}`}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Txt variant="callout" className="text-ink">
                    {m.label}
                  </Txt>
                  <Txt variant="micro">
                    {done ? 'Ready' : downloadStarted ? `${pct}%` : `${m.approxSizeMB} MB`}
                  </Txt>
                </View>
                <ProgressBar
                  pct={pct}
                  color={done ? palette.moods.wealth : palette.ink}
                  trackColor={palette.hairline}
                />
              </View>
            );
          })}
          {!downloadStarted ? (
            <View style={{ marginTop: 4 }}>
              <GlassButton
                onPress={startDownload}
                accessibilityLabel="Download models"
                testID="onb-download"
                radius={14}
                style={{ height: 48 }}
              >
                <Txt variant="callout" className="text-ink">
                  Download now
                </Txt>
              </GlassButton>
            </View>
          ) : (
            <Txt variant="micro" style={{ marginTop: 4 }}>
              {allReady ? '✓ Offline-ready — no internet needed from here.' : 'Downloading…'}
            </Txt>
          )}
        </View>
      ) : null}
    </OnboardingView>
  );
}

function inputStyle(palette: ReturnType<typeof usePalette>) {
  return {
    fontFamily: 'SpaceMono',
    fontSize: 15,
    color: palette.ink,
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.hairline,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  } as const;
}
