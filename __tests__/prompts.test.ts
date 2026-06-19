import { describe, expect, it } from '@jest/globals';

import { parseLabeled, parseMemoryLines, parseTagLines } from '@/ai/real/prompts';

describe('parseLabeled (executorch summary/insight)', () => {
  it('extracts each field up to the next label', () => {
    const raw =
      'Title: Teeth and hollow bread\nSummary: You dreamt your teeth fell out after eating hard bread. It felt hollow and fragile.';
    expect(parseLabeled(raw, 'Title')).toBe('Teeth and hollow bread');
    expect(parseLabeled(raw, 'Summary')).toBe(
      'You dreamt your teeth fell out after eating hard bread. It felt hollow and fragile.',
    );
  });
  it('is empty when the label is absent (caller falls back to prose)', () => {
    expect(parseLabeled('You dreamt your teeth fell out.', 'Summary')).toBe('');
  });
});

describe('parseTagLines (executorch tags)', () => {
  it('parses mood/theme lines, tolerating bullets + surrounding chatter', () => {
    const raw = 'Here are the tags:\n- mood: anxious\ntheme: Teeth\ntheme: Food\nnonsense line';
    expect(parseTagLines(raw)).toEqual([
      { label: 'anxious', category: 'mood', weight: 0.6 },
      { label: 'Teeth', category: 'theme', weight: 0.6 },
      { label: 'Food', category: 'theme', weight: 0.6 },
    ]);
  });
});

describe('parseMemoryLines (executorch memories)', () => {
  it('parses "kind: label - summary" lines', () => {
    const raw = 'person: Mother - recurs in stressful dreams\nsymbol: Teeth - fear of losing control';
    expect(parseMemoryLines(raw)).toEqual([
      { kind: 'person', label: 'Mother', summary: 'recurs in stressful dreams', confidence: 0.6 },
      { kind: 'symbol', label: 'Teeth', summary: 'fear of losing control', confidence: 0.6 },
    ]);
  });
  it('returns [] for an explicit NONE', () => {
    expect(parseMemoryLines('NONE')).toEqual([]);
  });
});
