// Deterministic demo dataset (fixed clock) — reproduces the mockup state exactly.
// Used by MockManager (responses, RAG) and by seedDemo (DB + store writes). Pure
// data: no native imports, so it is safe in jest. __DEV__-only at the call sites.
import type { NewDream, NewInsight, NewMemory } from '@/db/schema';

import type { ChatTurn } from '../types';

/** The fixed "now" the demo is anchored to (the most recent dream is this morning). */
export const DEMO_NOW = new Date(2026, 4, 27, 9, 0, 0).getTime();
const at = (month: number, day: number, hh: number, mm: number) =>
  new Date(2026, month, day, hh, mm, 0).getTime();

export interface DemoTag {
  id: string;
  label: string;
  category: 'mood' | 'theme';
  colorKey: string;
}

export const DEMO_TAGS: DemoTag[] = [
  { id: 't-nightmare', label: 'nightmare', category: 'mood', colorKey: 'nightmare' },
  { id: 't-happy', label: 'happy', category: 'mood', colorKey: 'happy' },
  { id: 't-wealth', label: 'wealth', category: 'mood', colorKey: 'wealth' },
  { id: 't-funny', label: 'funny', category: 'mood', colorKey: 'funny' },
  { id: 't-weird', label: 'weird', category: 'mood', colorKey: 'weird' },
  { id: 't-conflict', label: 'Conflict', category: 'theme', colorKey: 'conflict' },
  { id: 't-money', label: 'Money', category: 'theme', colorKey: 'money' },
  { id: 't-time', label: 'Time', category: 'theme', colorKey: 'time' },
  { id: 't-work', label: 'Work', category: 'theme', colorKey: 'work' },
  { id: 't-people', label: 'People', category: 'theme', colorKey: 'people' },
  { id: 't-emotion', label: 'Emotion', category: 'theme', colorKey: 'emotion' },
  { id: 't-place', label: 'Place', category: 'theme', colorKey: 'place' },
];

export interface DemoDream {
  dream: NewDream;
  moodTagIds: string[];
  themeTags: { id: string; weight: number }[];
}

export const DEMO_DREAMS: DemoDream[] = [
  {
    dream: {
      id: 'd-flight',
      createdAt: at(4, 27, 9, 14),
      recordedAt: at(4, 27, 9, 12),
      title: 'Missing my flight',
      transcript:
        "Okay so I'm at the airport and I already know I'm late, like I can feel it before anything " +
        "even happens. I'm looking for my gate but the numbers keep climbing. 40, 50, 60, and mine's " +
        'always further down, and the hallway just keeps getting longer. I’m trying to run but my ' +
        'legs feel frozen, and when I try to shout for them to hold the plane nothing comes out.',
      summary:
        'This nightmare circles a familiar theme: running out of time and losing control no matter how ' +
        'hard you push against it. The stretching terminal, frozen legs, and silent shouting suggest a ' +
        'part of you feels unable to keep pace with something in your waking life right now.',
      audioDurationSec: 503,
      language: 'en',
      status: 'ready',
    },
    moodTagIds: ['t-nightmare'],
    themeTags: [
      { id: 't-work', weight: 0.95 },
      { id: 't-time', weight: 0.85 },
      { id: 't-conflict', weight: 0.6 },
      { id: 't-money', weight: 0.4 },
    ],
  },
  {
    dream: {
      id: 'd-promo',
      createdAt: at(4, 25, 8, 32),
      recordedAt: at(4, 25, 8, 30),
      title: 'Sudden promotion at my job',
      transcript:
        'My manager pulled me aside and told me I was being promoted, effective immediately. Everyone ' +
        'in the office was clapping, and somehow my desk had already been moved to a corner with a window.',
      summary:
        'A wish-fulfilment dream about recognition at work — the instant promotion and the window ' +
        'office point to a strong desire to be seen and rewarded for your effort.',
      audioDurationSec: 214,
      language: 'en',
      status: 'ready',
    },
    moodTagIds: ['t-happy', 't-wealth'],
    themeTags: [
      { id: 't-work', weight: 0.9 },
      { id: 't-money', weight: 0.7 },
    ],
  },
  {
    dream: {
      id: 'd-wedding',
      createdAt: at(4, 22, 9, 7),
      recordedAt: at(4, 22, 9, 5),
      title: "Attending my friend's wedding",
      transcript:
        "I was at my friend's wedding but the ceremony kept changing venues, and the cake was the size " +
        'of a car. Everyone found it hilarious and nobody seemed to mind.',
      summary:
        'A light, playful dream about connection and celebration — the absurd, shifting wedding ' +
        'reads as warmth toward your friendships rather than anxiety.',
      audioDurationSec: 168,
      language: 'en',
      status: 'ready',
    },
    moodTagIds: ['t-funny'],
    themeTags: [
      { id: 't-people', weight: 0.8 },
      { id: 't-emotion', weight: 0.55 },
    ],
  },
  {
    dream: {
      id: 'd-mango',
      createdAt: at(4, 19, 8, 52),
      recordedAt: at(4, 19, 8, 50),
      title: 'Fridge full of mangoes',
      transcript:
        'I opened the fridge and it was completely packed with mangoes — hundreds of them, perfectly ' +
        'ripe. Every shelf, the door, even the freezer. I had no idea where they came from.',
      summary:
        'A surreal abundance dream. The overflowing fridge of ripe fruit often reads as a feeling of ' +
        'plenty or unexpected opportunity arriving all at once.',
      audioDurationSec: 121,
      language: 'en',
      status: 'ready',
    },
    moodTagIds: ['t-weird'],
    themeTags: [{ id: 't-place', weight: 0.7 }],
  },
];

export const DEMO_MEMORIES: NewMemory[] = [
  {
    id: 'm-promotion',
    kind: 'recurring_theme',
    label: 'Work & promotion',
    summary: 'Often dreams about work and is anticipating a promotion at her job.',
    confidence: 0.82,
    firstSeenDreamId: 'd-promo',
    lastSeenDreamId: 'd-promo',
    occurrenceCount: 3,
    createdAt: DEMO_NOW,
    updatedAt: DEMO_NOW,
  },
];

export const DEMO_INSIGHT: NewInsight = {
  id: 'i-recent',
  kind: 'recent_topics',
  periodStart: DEMO_NOW - 30 * 86_400_000,
  periodEnd: DEMO_NOW,
  body:
    'In the last 30 days you had many work related dreams. You dreamed of getting a promotion, but also ' +
    "about being treated badly by your colleagues. This is a strong indicator that you're having " +
    'difficulties winding down after work. Try to include some mental health practices before going to ' +
    'bed to put your mind at ease.',
  themesJson: [
    { label: 'Work', count: 3 },
    { label: 'Money', count: 2 },
    { label: 'Conflict', count: 1 },
  ],
  suggestion: 'Try a short wind-down routine before bed to put your mind at ease.',
  generatedAt: DEMO_NOW,
};

export const DEMO_CHAT = {
  session: {
    id: 'c-1',
    createdAt: DEMO_NOW,
    title: 'Dream analysis',
    lastMessageAt: DEMO_NOW,
  },
  messages: [
    {
      id: 'cm-1',
      sessionId: 'c-1',
      role: 'assistant' as const,
      content: 'Hi Jessica, did you get that promotion?',
      createdAt: DEMO_NOW,
      citedDreamIds: ['d-promo'],
    },
  ],
};

export const DEMO_PROFILE = {
  name: 'Jessica Schaefer',
  age: 33,
  sex: 'female' as const,
  spokenLanguage: 'en' as const,
};

export const DEMO_CHAT_GREETING: ChatTurn = {
  role: 'assistant',
  content: DEMO_CHAT.messages[0].content,
};

// What the mock STT/LLM return for a *new* capture, so the record→processing loop
// produces a fresh, distinct dream (not a duplicate of a seeded one).
export const NEW_CAPTURE = {
  transcript:
    'I was flying low over a city at night. The streets looked like rivers of light, and I ' +
    "wasn't afraid at all — I just kept gliding between the towers, completely calm, listening " +
    'to the wind.',
  title: 'Flying over the city',
  summary:
    'A weightless, lucid flying dream. Gliding calmly above a glowing city often reflects a sense ' +
    'of freedom and control — a part of you rising above the day-to-day and seeing it from above.',
  durationSec: 96,
  tags: [
    { label: 'peaceful', category: 'mood' as const, colorKey: 'peaceful', weight: 0.5 },
    { label: 'Place', category: 'theme' as const, colorKey: 'place', weight: 0.6 },
    { label: 'Emotion', category: 'theme' as const, colorKey: 'emotion', weight: 0.85 },
  ],
};
