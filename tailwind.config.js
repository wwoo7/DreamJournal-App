const tokens = require('./src/design/tokens');

const px = (n) => `${n}px`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // Dream Journal semantic palette — runtime-themed via CSS variables
        // (defaults in src/global.css :root; overridden by ThemeProvider).
        paper: 'var(--paper)',
        'paper-edge': 'var(--paper-edge)',
        card: 'var(--card)',
        'card-alt': 'var(--card-alt)',
        ink: 'var(--ink)',
        'ink-soft': 'var(--ink-soft)',
        muted: 'var(--muted)',
        hairline: 'var(--hairline)',
        'tab-bar': 'var(--tab-bar)',
        'tab-active': 'var(--tab-active)',
        danger: 'var(--danger)',
        // legacy/compat (used only by the disposable placeholder)
        primary: tokens.colors.primary,
        'primary-light': tokens.colors.primaryLight,
        accent: tokens.colors.accent,
        'accent-light': tokens.colors.accentLight,
        background: tokens.colors.background,
        surface: tokens.colors.surface,
        text: tokens.colors.text,
        'text-secondary': tokens.colors.textSecondary,
        border: tokens.colors.border,
        success: tokens.colors.success,
        pending: tokens.colors.pending,
      },
      fontFamily: {
        mono: [tokens.fontFamily.mono],
        'mono-bold': [tokens.fontFamily.monoBold],
      },
      borderRadius: {
        button: px(tokens.radius.button),
        card: px(tokens.radius.card),
        hero: px(tokens.radius.hero),
        badge: px(tokens.radius.badge),
        pill: px(tokens.radius.pill),
      },
      fontSize: {
        caption: px(tokens.type.caption),
        micro: px(tokens.type.micro),
        callout: px(tokens.type.callout),
        label: px(tokens.type.label),
        body: px(tokens.type.body),
        button: px(tokens.type.button),
        headline: px(tokens.type.headline),
        title: px(tokens.type.title),
        display: px(tokens.type.display),
        'large-title': px(tokens.type.largeTitle),
        'big-number': px(tokens.type.bigNumber),
      },
    },
  },
  plugins: [],
};
