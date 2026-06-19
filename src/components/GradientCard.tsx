// Hero gradient card — the signature lavender→pink→periwinkle CTA (Home "Record
// new dream"). Gradient colors come from the active palette.
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Pressable } from 'react-native';

import tokens from '@/design/tokens';
import { usePalette } from '@/design/theme';
import { haptics } from '@/lib/haptics';

export interface GradientCardProps {
  children: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  testID?: string;
}

export function GradientCard({ children, onPress, accessibilityLabel, testID }: GradientCardProps) {
  const palette = usePalette();
  return (
    <Pressable
      onPress={
        onPress
          ? () => {
              haptics.soft();
              onPress();
            }
          : undefined
      }
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
    >
      <LinearGradient
        colors={palette.gradients.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          borderRadius: tokens.radius.hero,
          minHeight: 184,
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}
      >
        {children}
      </LinearGradient>
    </Pressable>
  );
}
