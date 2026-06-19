// Clipped transcript preview — caps at ~120px and fades into the paper at the
// bottom; tapping opens the full transcript in a sheet.
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, View } from 'react-native';

import { usePalette } from '@/design/theme';
import { hexToRgba } from '@/lib/color';

import { Txt } from './Txt';

export function TranscriptPreview({
  text,
  onPress,
  maxHeight = 120,
}: {
  text: string;
  onPress: () => void;
  maxHeight?: number;
}) {
  const palette = usePalette();
  // Fade the paper color from 0→full alpha so the text dissolves into the
  // background (not into a gray haze, as "transparent" would).
  const fade: readonly [string, string] = [hexToRgba(palette.paper, 0), palette.paper];
  return (
    <Pressable onPress={onPress} accessibilityRole="button" testID="transcript-preview">
      <View style={{ maxHeight, overflow: 'hidden' }}>
        <Txt variant="body" className="leading-6">
          {text}
        </Txt>
      </View>
      <LinearGradient
        colors={fade}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 80 }}
        pointerEvents="none"
      />
    </Pressable>
  );
}
