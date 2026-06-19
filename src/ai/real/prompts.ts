// Prompts + tolerant JSON parsing for the on-device LLM. These are small quantized
// models, so every structured call uses a strict-JSON system prompt and we defensively
// extract/coerce the result (never trust clean JSON). Mirrors the shapes the mock
// returns so the rest of the app is identical on real vs. mock.
import type { MemoryKind, MemoryUpsert, TagDraft } from '@/ai/types';

export const SUMMARIZE_SYSTEM =
  'You are a dream-journal assistant. Given a dream transcript, reply with ONLY minified JSON ' +
  '{"title": string, "summary": string}. The title is 2–6 words. The summary is 2–3 warm, ' +
  'insightful sentences in second person. No markdown, no extra text.';

export const TAGS_SYSTEM =
  'Extract dream tags. Reply with ONLY a minified JSON array of ' +
  '{"label": string, "category": "mood" | "theme", "weight": number}. ' +
  'category "mood" = the emotional tone (1–2, lowercase, e.g. "happy", "nightmare"); ' +
  'category "theme" = recurring topics (e.g. "Work", "Money", "People"). ' +
  'weight is topic prominence 0..1. Return 2–5 tags total. No extra text.';

export const MEMORIES_SYSTEM =
  'Extract durable personal facts worth remembering across dreams. Reply with ONLY a minified ' +
  'JSON array of {"kind": "recurring_theme"|"symbol"|"person"|"place"|"emotion"|"preference", ' +
  '"label": string, "summary": string, "confidence": number}. confidence is 0..1. ' +
  'Return [] if nothing durable stands out. No extra text.';

export const INSIGHT_SYSTEM =
  'You write a gentle "recent topics" reflection over several dreams. Reply with ONLY minified ' +
  'JSON {"body": string, "suggestion": string}. body is 2–4 sentences in second person about the ' +
  'recurring themes; suggestion is one short, kind, actionable tip. No extra text.';

export const CHAT_SYSTEM =
  'You are a perceptive dream interpreter giving this person a focused reading of THEIR OWN ' +
  'dreams. Their relevant dreams are provided as context — anchor every reply in the specific, ' +
  'concrete details of those dreams (the actual images, people, places, and feelings), and name ' +
  'them. Commit to an interpretation: say what the dream most likely reflects about their waking ' +
  'life or inner state, and why, tying it to the dream\'s specifics. Be warm, vivid, and concise ' +
  '(2–4 sentences). Do NOT deflect with questions like "what did you do before bed", do NOT pad ' +
  'with filler such as "I\'m glad you\'re here", do NOT suggest keeping a dream journal (they ' +
  'already are), and do NOT list generic textbook meanings. Reply in plain text — no Markdown ' +
  'styling (no **bold**, italics, or # headings); a simple plain-line list is fine only if it ' +
  'truly helps. You may end with at most one short question, and only if it genuinely deepens ' +
  'the reading. Never give medical or clinical diagnoses.';

/** Pull the first JSON object/array out of an LLM reply (tolerates code fences + chatter). */
export function extractJson<T>(raw: string): T | null {
  if (!raw) return null;
  const cleaned = raw.replace(/```(?:json)?/gi, '').trim();
  const start = cleaned.search(/[[{]/);
  if (start < 0) return null;
  const close = cleaned[start] === '{' ? '}' : ']';
  const end = cleaned.lastIndexOf(close);
  if (end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1)) as T;
  } catch {
    return null;
  }
}

const MEMORY_KINDS: MemoryKind[] = [
  'recurring_theme',
  'symbol',
  'person',
  'place',
  'emotion',
  'preference',
];
const clamp01 = (n: unknown, fallback: number) =>
  typeof n === 'number' && n >= 0 && n <= 1 ? n : fallback;

/** Coerce a parsed tags payload into valid TagDrafts, dropping malformed entries. */
export function coerceTags(parsed: unknown): TagDraft[] {
  if (!Array.isArray(parsed)) return [];
  const out: TagDraft[] = [];
  for (const t of parsed) {
    if (!t || typeof t.label !== 'string') continue;
    const category = t.category === 'mood' || t.category === 'theme' ? t.category : 'theme';
    out.push({ label: t.label.trim(), category, weight: clamp01(t.weight, 0.5) });
  }
  return out.slice(0, 6);
}

/** Coerce a parsed memories payload into valid MemoryUpserts, dropping malformed entries. */
export function coerceMemories(parsed: unknown): MemoryUpsert[] {
  if (!Array.isArray(parsed)) return [];
  const out: MemoryUpsert[] = [];
  for (const m of parsed) {
    if (!m || typeof m.label !== 'string' || typeof m.summary !== 'string') continue;
    const kind: MemoryKind = MEMORY_KINDS.includes(m.kind) ? m.kind : 'recurring_theme';
    out.push({ kind, label: m.label.trim(), summary: m.summary.trim(), confidence: clamp01(m.confidence, 0.5) });
  }
  return out;
}

// ── Executorch (small-model) variants ────────────────────────────────────────────────
// Small on-device models (LFM2.5 350M / 1.2B) handle conversational prose well but botch
// strict JSON — they spend their limited capacity on the format and go off-topic (the chat,
// which is plain prose, works great; the JSON summarize/tags don't). So the executorch
// adapter asks for a simple LABELED text format and parses it with regex. The Apple
// Foundation Models path keeps the JSON prompts above — it handles them reliably, so this
// does NOT touch the Apple-Intelligence (iPhone 16 Pro) experience.

export const EXEC_SUMMARIZE_SYSTEM =
  'You are a dream-journal assistant. Read the dream and reply in EXACTLY this format, with ' +
  'nothing else:\nTitle: <a 2-6 word title>\nSummary: <2-3 warm, insightful sentences in second person>';

export const EXEC_TAGS_SYSTEM =
  'Label this dream. Reply with 2-5 lines, one tag per line and nothing else, in this format:\n' +
  'mood: <one lowercase word, e.g. happy, anxious>\ntheme: <a short topic, e.g. Work, Family>\n' +
  'Give 1-2 mood lines and 1-3 theme lines.';

export const EXEC_MEMORIES_SYSTEM =
  'Note durable personal facts worth remembering across dreams. Reply with 0-4 lines, one per ' +
  'line and nothing else, in this format:\n<kind>: <label> - <short description>\n' +
  'where <kind> is one of recurring_theme, symbol, person, place, emotion, preference. ' +
  'If nothing durable stands out, reply with exactly: NONE';

export const EXEC_INSIGHT_SYSTEM =
  'Write a gentle reflection over several dreams. Reply in EXACTLY this format, nothing else:\n' +
  'Reflection: <2-4 sentences in second person about the recurring themes>\n' +
  'Suggestion: <one short, kind, actionable tip>';

/** Text after "Label:" up to the next "Word:" label line (or end). Case-insensitive. */
export function parseLabeled(raw: string, label: string): string {
  const re = new RegExp(`${label}\\s*:\\s*([\\s\\S]*?)(?:\\n[ \\t]*[A-Za-z][\\w ]{1,18}:|$)`, 'i');
  return raw.match(re)?.[1]?.trim() ?? '';
}

/** Parse "mood: x" / "theme: y" lines into TagDrafts (uniform weight — small models don't
 *  rank reliably). */
export function parseTagLines(raw: string): TagDraft[] {
  const out: TagDraft[] = [];
  for (const line of raw.split('\n')) {
    const m = line.match(/^\s*[-*•]?\s*(mood|theme)\s*:\s*(.+)$/i);
    if (!m) continue;
    const category = m[1].toLowerCase() === 'mood' ? 'mood' : 'theme';
    const label = m[2].replace(/^[-•"'\s]+|["'\s]+$/g, '').trim();
    if (label && label.toUpperCase() !== 'NONE') out.push({ label, category, weight: 0.6 });
  }
  return out.slice(0, 6);
}

/** Parse "<kind>: <label> - <summary>" lines into MemoryUpserts. */
export function parseMemoryLines(raw: string): MemoryUpsert[] {
  if (/^\s*NONE\s*$/im.test(raw.trim())) return [];
  const out: MemoryUpsert[] = [];
  for (const line of raw.split('\n')) {
    const m = line.match(
      /^\s*[-*•]?\s*(recurring_theme|symbol|person|place|emotion|preference)\s*:\s*(.+?)\s*[—–-]\s*(.+?)\s*$/i,
    );
    if (!m) continue;
    out.push({ kind: m[1].toLowerCase() as MemoryKind, label: m[2].trim(), summary: m[3].trim(), confidence: 0.6 });
  }
  return out.slice(0, 4);
}
