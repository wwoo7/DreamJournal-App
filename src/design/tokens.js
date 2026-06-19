// Design tokens — the single source of truth for Dream Journal's visual system.
// Consumed by tailwind.config.js (NativeWind classes) and by TS/engines that need
// raw values (expo-linear-gradient color arrays, react-native-svg props, tagColor()).
//
// DERIVED, not guessed: every hex below was sampled from example/screens/*.png
// (see PLAN.md §3 "Design tokens" for the sample table). Direction: monospace type
// on warm cream paper, with sparse pastel gradients as the only color. Light only —
// no dark mode. Three light palettes (vibrant = the mockup, calm = cooler, dusk =
// warmer) selectable at runtime; they share structure and differ only in hue. The
// active palette is applied via CSS variables (PLAN.md §"Theming"); gradients and
// SVG read themes[active] directly through a useTheme() selector on profile.theme.

// ── Structural scale — identical across all three palettes ────────────────────
const radius = { button: 14, card: 20, hero: 26, badge: 24, pill: 9999, full: 9999 };

// Monospace throughout. Space Mono (typewriter/editorial feel) — loaded at runtime
// via expo-font; RN custom fonts don't synthesize weight, so bold is its own family.
const fontFamily = { mono: 'SpaceMono', monoBold: 'SpaceMono-Bold' };

// Type scale read off the mockup (monospace runs wide, so sizes feel a step larger).
const type = {
  caption: 11, // tiny labels
  micro: 12, // card date · muted meta
  callout: 13, // small body · settings label
  label: 13,
  body: 14, // paragraph body · settings value
  button: 15,
  headline: 17, // section headers ("Recent topics")
  title: 20, // dream title · hero CTA
  display: 24, // record/chat centered prompt
  largeTitle: 26, // screen titles ("Good Morning", "Dream Archive")
  bigNumber: 30, // empty-state numerals
};

const shadow = {
  card: '0px 2px 12px rgba(26,23,20,0.06)', // quiet
  hero: '0px 10px 28px rgba(26,23,20,0.10)',
};

// ── Palettes ──────────────────────────────────────────────────────────────────
// vibrant = sampled from the mockup; calm/dusk derived cooler/warmer from it.
// Each palette is a full set: paper/card/ink scale + the three signature gradients
// + waveform colors + topic(theme-blob) and mood(dot) hue maps.
const vibrant = {
  name: 'Vibrant',
  paper: '#F2E8DA', // warm cream "paper" (sampled)
  paperEdge: '#EFE3D2', // subtle lower-depth cream
  card: '#F4ECE1', // off-white card on cream (sampled)
  cardAlt: '#F8F2E9', // raised/pressed card
  ink: '#1A1714', // near-black warm ink
  inkSoft: '#6E655A', // secondary text
  muted: '#A89C8B', // dates · muted labels
  hairline: '#E7DCCB', // card border · divider
  tabBar: '#EAD9C1', // capsule tab strip (sampled tan)
  tabActive: '#E7DAEC', // active pill wash (soft lavender)
  danger: '#C8553D', // "Delete My Data"
  gradients: {
    hero: ['#D2B4DE', '#E0A7CF', '#C3BBE6'], // lavender → pink → periwinkle (diagonal)
    record: ['#AEB0DD', '#D7A9D5', '#F0A6CB', '#CBBEE6'], // periwinkle → pink → lavender (vertical)
    chatField: ['#C3C4EA', '#AEB0DD'], // periwinkle field
    chatGlow: '#F2F4FF', // white center glow
  },
  wave: { record: '#EF8FBE', recordSoft: '#F5BCD8', chat: '#AEB6E8', chatSoft: '#CDD2F3' },
  topics: {
    conflict: '#F2A1B0', money: '#DFB54A', time: '#6CC76E', work: '#7EC9DD',
    people: '#B79BE0', place: '#5FC4B0', emotion: '#EF9F86', body: '#E58FA8',
  },
  moods: {
    nightmare: '#EF8FB3', happy: '#74C77E', wealth: '#4FAE6E', funny: '#E6C24C',
    weird: '#C7A579', sad: '#8FA6D6', peaceful: '#8DCBB3', anxious: '#E0A06A', neutral: '#B6AA98',
  },
};

const calm = {
  name: 'Calm',
  paper: '#EDEAE2', paperEdge: '#E7E4DB', card: '#F1EFE8', cardAlt: '#F6F4EE',
  ink: '#181A1C', inkSoft: '#5F6168', muted: '#9AA0A8', hairline: '#DFE0DC',
  tabBar: '#DDE0E4', tabActive: '#E2E4F0', danger: '#B05A4E',
  gradients: {
    hero: ['#C2C2E6', '#B9CBEA', '#C7CDEC'], // lavender → sky → periwinkle
    record: ['#AEB2E4', '#A6C5E6', '#C6CFEC'],
    chatField: ['#C2CAEC', '#AEB6E2'],
    chatGlow: '#F0F4FF',
  },
  wave: { record: '#8FA8E6', recordSoft: '#BFCBF0', chat: '#9FB4E8', chatSoft: '#CBD4F2' },
  topics: {
    conflict: '#E895A8', money: '#CDBC6A', time: '#5FC0A0', work: '#74C2DD',
    people: '#A99CE2', place: '#67C3C0', emotion: '#9FB0E0', body: '#C99AC8',
  },
  moods: {
    nightmare: '#D98FB0', happy: '#6CC0A0', wealth: '#4FA6A0', funny: '#D6C26A',
    weird: '#B6A892', sad: '#8FA6D6', peaceful: '#8DCBC8', anxious: '#C9A6C0', neutral: '#A6A8AE',
  },
};

const dusk = {
  name: 'Dusk',
  paper: '#EFE0CE', paperEdge: '#EAD8C2', card: '#F4E8D8', cardAlt: '#F8EEE1',
  ink: '#211A15', inkSoft: '#75685A', muted: '#B0A089', hairline: '#E6D6C2',
  tabBar: '#E7D2B8', tabActive: '#ECDCD0', danger: '#C8553D',
  gradients: {
    hero: ['#E0AEB6', '#E8B79A', '#D2AEC6'], // rose → amber → mauve
    record: ['#D7A6B0', '#E8B492', '#D8B4C2'],
    chatField: ['#D9BAC4', '#CBA6B2'],
    chatGlow: '#FBF2EB',
  },
  wave: { record: '#DD8F9A', recordSoft: '#EFC0C8', chat: '#C99FB0', chatSoft: '#E6CCD6' },
  topics: {
    conflict: '#EE9A86', money: '#DCA845', time: '#9CC05E', work: '#6FC0C0',
    people: '#C79AD0', place: '#73C0A0', emotion: '#EE9F80', body: '#E58FA0',
  },
  moods: {
    nightmare: '#E5887A', happy: '#9CC05E', wealth: '#6FA84E', funny: '#E6B84C',
    weird: '#C7A579', sad: '#A99CC8', peaceful: '#90C4A0', anxious: '#E0A06A', neutral: '#B6A88F',
  },
};

const themes = { vibrant, calm, dusk };

// Ordered hue wheels — deterministic fallback when a tag label isn't in the
// per-palette map. The tagColor() engine hashes an unknown label to a wheel slot,
// so colors stay reproducible and never hardcoded per screen (CLAUDE.md rule).
const topicWheel = Object.values(vibrant.topics);
const moodWheel = Object.values(vibrant.moods);

// ── Legacy/compat keys ─────────────────────────────────────────────────────────
// The scaffold placeholder (src/app/index.tsx, src/components/Card.tsx) and the
// current tailwind.config read these. Kept at their original neutral values so the
// placeholder + its snapshot stay green; project-build migrates screens onto the
// semantic palette above and then deletes the placeholder and this block.
const colors = {
  primary: '#6366F1',
  primaryLight: '#EEF0FF',
  accent: '#EC4899',
  accentLight: '#FCE7F3',
  background: '#FFFFFF',
  surface: '#F5F6FA',
  text: '#0F1222',
  textSecondary: '#6B7280',
  border: '#E6E8F0',
  success: '#22C55E',
  pending: '#AEB4C2',
};
const accents = ['#6366F1', '#EC4899', '#06B6D4'];
const gradient = { from: '#6366F1', via: '#A855F7', to: '#EC4899' };

// fontSize kept as the legacy key for tailwind back-compat; `type` is the real scale.
const fontSize = {
  caption: 12, callout: 14, body: 16, button: 16, headline: 17,
  title: 20, largeTitle: 28, bigNumber: 48,
};

module.exports = {
  // structural (shared)
  radius,
  fontFamily,
  type,
  shadow,
  // palettes + runtime theming
  themes,
  defaultTheme: 'vibrant',
  topicWheel,
  moodWheel,
  // legacy/compat (removed in the build phase)
  colors,
  accents,
  gradient,
  fontSize,
};
