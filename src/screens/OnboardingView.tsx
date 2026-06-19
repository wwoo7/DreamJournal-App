// Presentational onboarding chrome — a progress strip, a step title/subtitle, the
// step body (supplied by the container as children), and a footer Continue button.
// Pure of props so it snapshots deterministically; the container owns step state.
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GlassButton, Txt } from '@/components';
import type { Palette } from '@/design/tokens';

export interface OnboardingViewProps {
  step: number;
  stepCount: number;
  title: string;
  subtitle?: string;
  palette: Palette;
  children?: ReactNode;
  onBack?: () => void;
  onContinue: () => void;
  continueLabel: string;
  continueEnabled?: boolean;
  testID?: string;
}

export function OnboardingView({
  step,
  stepCount,
  title,
  subtitle,
  palette,
  children,
  onBack,
  onContinue,
  continueLabel,
  continueEnabled = true,
  testID,
}: OnboardingViewProps) {
  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-paper" testID={testID}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={{ flex: 1, paddingHorizontal: 28, paddingTop: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, height: 32 }}>
            {onBack ? (
              <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Back" testID="onb-back" hitSlop={12}>
                <Txt variant="title" className="text-ink">
                  ←
                </Txt>
              </Pressable>
            ) : null}
            <View style={{ flex: 1, flexDirection: 'row', gap: 6 }}>
              {Array.from({ length: stepCount }, (_, i) => (
                <View
                  key={i}
                  style={{
                    flex: 1,
                    height: 4,
                    borderRadius: 999,
                    backgroundColor: i <= step ? palette.ink : palette.hairline,
                  }}
                />
              ))}
            </View>
          </View>

          {/* Scrollable so the keyboard never hides a focused input; the progress strip
              and Continue button stay pinned. */}
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ flexGrow: 1 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={{ marginTop: 36 }}>
              <Txt variant="largeTitle" style={{ lineHeight: 34 }}>
                {title}
              </Txt>
              {subtitle ? (
                <Txt variant="body" className="leading-6" style={{ marginTop: 12 }}>
                  {subtitle}
                </Txt>
              ) : null}
            </View>

            <View style={{ flex: 1, marginTop: 28 }}>{children}</View>
          </ScrollView>

          <View style={{ marginTop: 12, marginBottom: 12 }}>
            <GlassButton
              onPress={onContinue}
              disabled={!continueEnabled}
              accessibilityLabel={continueLabel}
              testID="onb-continue"
              radius={16}
              tintColor={palette.ink}
              style={{ height: 54 }}
            >
              <Txt variant="body" style={{ color: palette.paper }} className="font-mono-bold">
                {continueLabel}
              </Txt>
            </GlassButton>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
