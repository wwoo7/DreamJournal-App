// Tiny gradient pill previewing a palette's signature accent colors (Settings
// "Theme" row).
import { LinearGradient } from 'expo-linear-gradient';

export function ThemeSwatch({ colors }: { colors: readonly string[] }) {
  const [c0, c1, ...rest] = colors;
  return (
    <LinearGradient
      colors={[c0, c1, ...rest]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={{ width: 30, height: 16, borderRadius: 8 }}
    />
  );
}
