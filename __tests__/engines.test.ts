import { describe, expect, it } from '@jest/globals';

import { DEMO_DREAMS, DEMO_NOW, DEMO_TAGS } from '@/ai/mock/demoData';
import { createMockAI } from '@/ai/mock/MockManager';
import tokens from '@/design/tokens';
import {
  aggregateThemes,
  buildRecentTopicsInsight,
  chatGreeting,
  formatDreamDate,
  formatDuration,
  greeting,
  insightStale,
  mergeMemory,
  pickModelTier,
  pickSttModel,
  recentTopicsWindow,
  resolveLlmId,
  tagColor,
  timeOfDay,
} from '@/engines';

describe('greeting', () => {
  it('buckets by hour', () => {
    expect(timeOfDay(new Date(2026, 0, 1, 8))).toBe('morning');
    expect(timeOfDay(new Date(2026, 0, 1, 13))).toBe('afternoon');
    expect(timeOfDay(new Date(2026, 0, 1, 20))).toBe('evening');
  });
  it('appends a name when present (matches mockup)', () => {
    expect(greeting(new Date(2026, 0, 1, 8), 'Jessica')).toBe('Good Morning, Jessica');
    expect(greeting(new Date(2026, 0, 1, 8), '  ')).toBe('Good Morning');
    expect(greeting(new Date(2026, 0, 1, 20))).toBe('Good Evening');
  });
});

describe('format', () => {
  it('formats a dream date as MM/DD/YYYY - Weekday', () => {
    expect(formatDreamDate(new Date(2026, 4, 27, 9))).toBe('05/27/2026 - Wednesday');
  });
  it('formats durations as mm:ss', () => {
    expect(formatDuration(503)).toBe('08:23');
    expect(formatDuration(157)).toBe('02:37');
    expect(formatDuration(0)).toBe('00:00');
    expect(formatDuration(-5)).toBe('00:00');
  });
});

describe('tagColor', () => {
  const p = tokens.themes.vibrant;
  it('resolves known mood/theme labels from the palette map', () => {
    expect(tagColor({ label: 'nightmare', category: 'mood' }, p)).toBe(p.moods.nightmare);
    expect(tagColor({ label: 'Work', category: 'theme' }, p)).toBe(p.topics.work);
  });
  it('prefers an explicit colorKey', () => {
    expect(tagColor({ label: 'bad dream', category: 'mood', colorKey: 'nightmare' }, p)).toBe(
      p.moods.nightmare,
    );
  });
  it('is deterministic for unknown labels and stays in-palette', () => {
    const a = tagColor({ label: 'flying', category: 'theme' }, p);
    const b = tagColor({ label: 'flying', category: 'theme' }, p);
    expect(a).toBe(b);
    expect(Object.values(p.topics)).toContain(a);
  });
});

describe('insights', () => {
  const now = new Date(2026, 4, 27, 9).getTime();
  it('windows the last 30 days', () => {
    const w = recentTopicsWindow(now);
    expect(w.periodEnd).toBe(now);
    expect(w.periodStart).toBe(now - 30 * 86_400_000);
  });
  it('is fresh inside the window with no newer dreams', () => {
    const insight = { periodEnd: now + 1000, generatedAt: now };
    expect(insightStale(insight, now, now - 1000)).toBe(false);
  });
  it('is stale once the window rolls past or a newer dream arrives', () => {
    expect(insightStale({ periodEnd: now - 1, generatedAt: now - 10 }, now)).toBe(true);
    expect(insightStale({ periodEnd: now + 1000, generatedAt: now }, now, now + 5)).toBe(true);
  });
});

describe('recent-topics insight generation', () => {
  it('counts theme labels by frequency, most frequent first', () => {
    expect(aggregateThemes(['Work', 'Money', 'Work', 'Time'])).toEqual([
      { label: 'Work', count: 2 },
      { label: 'Money', count: 1 },
      { label: 'Time', count: 1 },
    ]);
    expect(aggregateThemes([])).toEqual([]);
  });

  it('builds a recent_topics insight from recorded dreams (via the deterministic mock)', async () => {
    const ai = createMockAI();
    const labelById = new Map(DEMO_TAGS.map((t) => [t.id, t.label]));
    const dreams = DEMO_DREAMS.map((d) => ({
      title: d.dream.title ?? '',
      summary: d.dream.summary ?? '',
    }));
    const themeLabels = DEMO_DREAMS.flatMap((d) =>
      d.themeTags.map((t) => labelById.get(t.id) ?? ''),
    );

    const insight = await buildRecentTopicsInsight({ now: DEMO_NOW, dreams, themeLabels, llm: ai.llm });

    if (!insight) throw new Error('expected an insight to be built');
    expect(insight.kind).toBe('recent_topics');
    expect(insight.periodEnd).toBe(DEMO_NOW);
    expect(insight.periodStart).toBe(DEMO_NOW - 30 * 86_400_000);
    // Work appears in two dreams (d-flight + d-promo) → the dominant theme has count 2.
    expect(insight.themesJson).toContainEqual({ label: 'Work', count: 2 });
    expect(insight.themesJson?.[0]?.count).toBe(2);
    expect(insight.body).toBeTruthy();
    expect(insight.suggestion).toBeTruthy();
  });

  it('returns null when no dreams fall in the window', async () => {
    const ai = createMockAI();
    const insight = await buildRecentTopicsInsight({
      now: DEMO_NOW,
      dreams: [],
      themeLabels: [],
      llm: ai.llm,
    });
    expect(insight).toBeNull();
  });
});

describe('chatGreeting', () => {
  it('seeds the opener from the strongest memory (matches the mockup line)', () => {
    expect(
      chatGreeting({
        name: 'Jessica Schaefer',
        memory: {
          label: 'Work & promotion',
          summary: 'Often dreams about work and is anticipating a promotion at her job.',
        },
      }),
    ).toBe('Hi Jessica, did you get that promotion?');
  });
  it('falls back to a generic opener with no memory yet', () => {
    expect(chatGreeting({ name: 'Sam', memory: null })).toBe(
      'Hi Sam, what did you dream about last night?',
    );
    expect(chatGreeting({})).toBe('Hi there, what did you dream about last night?');
  });
});

describe('pickModelTier', () => {
  it('respects an explicit override', () => {
    expect(pickModelTier(4, 'deep')).toBe('deep');
    expect(pickModelTier(16, 'balanced')).toBe('balanced');
  });
  it('auto-picks by device RAM (Qwen3 on 8 GB+, LFM2.5 below)', () => {
    expect(pickModelTier(4, 'auto')).toBe('balanced');
    expect(pickModelTier(8, 'auto')).toBe('deep');
  });
});

describe('pickSttModel', () => {
  it('small Whisper on low-RAM (4 GB), large-v3-turbo otherwise', () => {
    expect(pickSttModel(4)).toBe('ggml-small-q5_1'); // iPhone 11 / 13
    expect(pickSttModel(6)).toBe('ggml-large-v3-turbo-q5_0');
    expect(pickSttModel(8)).toBe('ggml-large-v3-turbo-q5_0');
  });
});

describe('resolveLlmId', () => {
  it('forces the tiny 350M model on low-RAM (4 GB) regardless of tier — the 1.2B jetsam-OOMs an A13', () => {
    expect(resolveLlmId(4, 'balanced')).toBe('LFM2_5_350M_QUANTIZED');
    expect(resolveLlmId(4, 'deep')).toBe('LFM2_5_350M_QUANTIZED'); // deep is NOT honored on 4 GB
    expect(resolveLlmId(4, 'auto')).toBe('LFM2_5_350M_QUANTIZED');
  });
  it('honors the tier with fp16 models on high-RAM', () => {
    expect(resolveLlmId(8, 'balanced')).toBe('LFM2_5_1_2B_INSTRUCT');
    expect(resolveLlmId(8, 'deep')).toBe('QWEN3_4B');
    expect(resolveLlmId(8, 'auto')).toBe('QWEN3_4B');
  });
});

describe('mergeMemory', () => {
  const upsert = { kind: 'recurring_theme' as const, label: 'Work', summary: 'newer', confidence: 0.6 };
  it('creates a fresh memory when none exists', () => {
    const m = mergeMemory(null, upsert, { dreamId: 'd1', now: 100 });
    expect(m.occurrenceCount).toBe(1);
    expect(m.confidence).toBe(0.6);
    expect(m.lastSeenDreamId).toBe('d1');
  });
  it('merges into an existing memory: bumps count, widens confidence, advances lastSeen', () => {
    const m = mergeMemory(
      { confidence: 0.8, occurrenceCount: 3, summary: 'older' },
      upsert,
      { dreamId: 'd2', now: 200 },
    );
    expect(m.occurrenceCount).toBe(4);
    expect(m.confidence).toBe(0.8);
    expect(m.summary).toBe('newer');
    expect(m.lastSeenDreamId).toBe('d2');
    expect(m.updatedAt).toBe(200);
  });
});
