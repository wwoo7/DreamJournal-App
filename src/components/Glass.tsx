// Liquid-glass button/pill. On iOS 26 it renders the native UIGlassEffect (refractive,
// interactive) via expo-glass-effect; it falls back to a light translucent capsule on
// older iOS or when Reduce Transparency is on. A Pressable owns onPress + accessibility
// (the glass is a View, not a button), so existing testID/label wiring transplants.
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Pressable, type StyleProp, View, type ViewStyle } from 'react-native';

import { usePalette } from '@/design/theme';
import { haptics } from '@/lib/haptics';

function useGlassEnabled() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceTransparencyEnabled().then((v) => {
      if (active) setReduce(v);
    });
    const sub = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setReduce);
    return () => {
      active = false;
      sub.remove();
    };
  }, []);
  return isLiquidGlassAvailable() && !reduce;
}

export interface GlassButtonProps {
  children: ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  /** 999 = capsule/pill (default); 14/16 = rounded button. */
  radius?: number;
  glassEffectStyle?: 'regular' | 'clear';
  tintColor?: string;
  /** Padding / size live here (applied to the glass surface). */
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityRole?: 'button' | 'link';
  testID?: string;
}

export function GlassButton({
  children,
  onPress,
  disabled = false,
  radius = 999,
  glassEffectStyle = 'regular',
  tintColor,
  style,
  accessibilityLabel,
  accessibilityRole = 'button',
  testID,
}: GlassButtonProps) {
  const palette = usePalette();
  const glass = useGlassEnabled();
  const shape: ViewStyle = {
    borderRadius: radius,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  };

  const inner = glass ? (
    <GlassView
      glassEffectStyle={glassEffectStyle}
      isInteractive={!disabled}
      tintColor={tintColor}
      style={[shape, style]}
    >
      {children}
    </GlassView>
  ) : (
    <View
      style={[shape, style, { backgroundColor: 'rgba(255,255,255,0.5)', borderWidth: 1, borderColor: palette.hairline }]}
    >
      {children}
    </View>
  );

  return (
    <Pressable
      onPress={
        disabled
          ? undefined
          : () => {
              haptics.soft();
              onPress?.();
            }
      }
      disabled={disabled}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      testID={testID}
      style={{ opacity: disabled ? 0.45 : 1 }}
    >
      {inner}
    </Pressable>
  );
}
