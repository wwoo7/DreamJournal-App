// Types for the CommonJS tokens module so tailwind.config.js and TS share one source.

export interface Palette {
  name: string;
  paper: string;
  paperEdge: string;
  card: string;
  cardAlt: string;
  ink: string;
  inkSoft: string;
  muted: string;
  hairline: string;
  tabBar: string;
  tabActive: string;
  danger: string;
  gradients: {
    hero: readonly [string, string, ...string[]];
    record: readonly [string, string, ...string[]];
    chatField: readonly [string, string, ...string[]];
    chatGlow: string;
  };
  wave: { record: string; recordSoft: string; chat: string; chatSoft: string };
  topics: Record<string, string>;
  moods: Record<string, string>;
}

export type ThemeId = 'vibrant' | 'calm' | 'dusk';

declare const tokens: {
  // structural (shared across palettes)
  radius: { button: number; card: number; hero: number; badge: number; pill: number; full: number };
  fontFamily: { mono: string; monoBold: string };
  type: {
    caption: number;
    micro: number;
    callout: number;
    label: number;
    body: number;
    button: number;
    headline: number;
    title: number;
    display: number;
    largeTitle: number;
    bigNumber: number;
  };
  shadow: { card: string; hero: string };
  // palettes + runtime theming
  themes: Record<ThemeId, Palette>;
  defaultTheme: ThemeId;
  topicWheel: string[];
  moodWheel: string[];
  // legacy/compat (removed in the build phase)
  colors: {
    primary: string;
    primaryLight: string;
    accent: string;
    accentLight: string;
    background: string;
    surface: string;
    text: string;
    textSecondary: string;
    border: string;
    success: string;
    pending: string;
  };
  accents: string[];
  gradient: { from: string; via: string; to: string };
  fontSize: {
    caption: number;
    callout: number;
    body: number;
    button: number;
    headline: number;
    title: number;
    largeTitle: number;
    bigNumber: number;
  };
};
export = tokens;
