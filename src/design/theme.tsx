// Runtime theming. `usePalette()` returns the active palette object for code that
// needs raw values (expo-linear-gradient color arrays, react-native-svg, tagColor).
// `ThemeProvider` injects the palette's semantic colors as CSS variables so NativeWind
// classes (bg-paper, text-ink, …) follow the selected theme. Vibrant is the default
// (src/global.css :root); switching to Calm/Dusk overrides the vars here.
import { vars } from 'nativewind';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import tokens from '@/design/tokens';
import type { Palette } from '@/design/tokens';
import { usePrefsStore } from '@/store/usePrefsStore';

export function usePalette(): Palette {
  const theme = usePrefsStore((s) => s.theme);
  return tokens.themes[theme];
}

function paletteVars(p: Palette) {
  return vars({
    '--paper': p.paper,
    '--paper-edge': p.paperEdge,
    '--card': p.card,
    '--card-alt': p.cardAlt,
    '--ink': p.ink,
    '--ink-soft': p.inkSoft,
    '--muted': p.muted,
    '--hairline': p.hairline,
    '--tab-bar': p.tabBar,
    '--tab-active': p.tabActive,
    '--danger': p.danger,
  });
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return (
    <View style={paletteVars(palette)} className="flex-1 bg-paper">
      {children}
    </View>
  );
}
