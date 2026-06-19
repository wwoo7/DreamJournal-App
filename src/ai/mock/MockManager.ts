// Deterministic, native-free implementation of the AI contracts. Drives the UI on
// the simulator, in snapshot tests, and for the seeded demo so everything is
// reproducible without running a model. The real device impls live behind the same
// AISuite and are swapped in at the Record/Analysis milestone.
import type {
  AISuite,
  ChatTurn,
  DownloadProgress,
  DreamLLM,
  DreamRAG,
  Embedder,
  MemoryUpsert,
  ModelInfo,
  ModelManager,
  RagHit,
  SpeechLanguage,
  SpeechToText,
  TagDraft,
} from '../types';
import { DEMO_CHAT_GREETING, DEMO_DREAMS, NEW_CAPTURE } from './demoData';

const MODELS: ModelInfo[] = [
  { id: 'ggml-large-v3-turbo-q5_0', kind: 'stt', label: 'High Accuracy · Whisper large-v3-turbo', approxSizeMB: 574, recommendedMinRamGB: 4 },
  { id: 'ggml-small-q5_1', kind: 'stt', label: 'Storage Saver · Whisper small', approxSizeMB: 163, recommendedMinRamGB: 3 },
  { id: 'LFM2_5_350M_QUANTIZED', kind: 'llm', label: 'Compact · LFM2.5 350M (quantized)', approxSizeMB: 250, recommendedMinRamGB: 3 },
  { id: 'LFM2_5_1_2B_INSTRUCT', kind: 'llm', label: 'Balanced · LFM2.5 1.2B', approxSizeMB: 800, recommendedMinRamGB: 4 },
  { id: 'LFM2_5_1_2B_INSTRUCT_QUANTIZED', kind: 'llm', label: 'Balanced · LFM2.5 1.2B (quantized)', approxSizeMB: 700, recommendedMinRamGB: 3 },
  { id: 'QWEN3_4B', kind: 'llm', label: 'Deep Analysis · Qwen3 4B', approxSizeMB: 2500, recommendedMinRamGB: 8 },
  { id: 'multilingual-e5-small', kind: 'embedding', label: 'Multilingual E5 small', approxSizeMB: 120, recommendedMinRamGB: 3 },
];

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Stable unit-length vector from text — same input always yields the same vector. */
function hashEmbed(text: string, dims = 32): number[] {
  const v = new Array<number>(dims).fill(0);
  for (let i = 0; i < text.length; i++) v[i % dims] += (text.charCodeAt(i) % 17) - 8;
  const norm = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  return v.map((x) => x / norm);
}

function titleFrom(transcript: string): string {
  const words = transcript.trim().split(/\s+/).slice(0, 5).join(' ');
  if (!words) return 'Untitled dream';
  return words[0].toUpperCase() + words.slice(1);
}

class MockSTT implements SpeechToText {
  async ensureModel() {}
  async transcribe(_audioPath: string, _opts: { language: SpeechLanguage }) {
    return { text: NEW_CAPTURE.transcript, durationSec: NEW_CAPTURE.durationSec };
  }
}

class MockLLM implements DreamLLM {
  async ensureModel() {}
  async unload() {}

  async summarize(transcript: string) {
    if (transcript === NEW_CAPTURE.transcript)
      return { title: NEW_CAPTURE.title, summary: NEW_CAPTURE.summary };
    const match = DEMO_DREAMS.find((d) => d.dream.transcript === transcript);
    if (match) return { title: match.dream.title ?? '', summary: match.dream.summary ?? '' };
    const title = titleFrom(transcript);
    return { title, summary: `A dream about ${title.toLowerCase()}.` };
  }

  async extractTags(transcript: string): Promise<TagDraft[]> {
    if (transcript === NEW_CAPTURE.transcript) return NEW_CAPTURE.tags;
    const t = transcript.toLowerCase();
    const tags: TagDraft[] = [];
    if (/(late|can'?t|frozen|lost|chase|missing)/.test(t))
      tags.push({ label: 'nightmare', category: 'mood', colorKey: 'nightmare', weight: 0.5 });
    if (/(promot|win|happy|celebrat|wedding)/.test(t))
      tags.push({ label: 'happy', category: 'mood', colorKey: 'happy', weight: 0.5 });
    if (/(work|job|office|boss|gate|flight)/.test(t))
      tags.push({ label: 'Work', category: 'theme', colorKey: 'work', weight: 0.85 });
    if (!tags.length) tags.push({ label: 'weird', category: 'mood', colorKey: 'weird', weight: 0.5 });
    return tags;
  }

  async extractMemories(): Promise<MemoryUpsert[]> {
    return [];
  }

  async generateInsight(input: {
    dreams: { title: string; summary: string }[];
    themes: { label: string; count: number }[];
  }): Promise<{ body: string; suggestion: string }> {
    const n = input.dreams.length;
    const top = input.themes[0];
    if (!top) {
      return {
        body: `Over your last ${n} dream${n === 1 ? '' : 's'} no single theme stood out yet — keep recording and your patterns will surface here.`,
        suggestion: 'Record a few more dreams to reveal your recurring themes.',
      };
    }
    const theme = top.label.toLowerCase();
    return {
      body: `In your last ${n} dream${n === 1 ? '' : 's'}, ${top.label} came up most often (${top.count} time${top.count === 1 ? '' : 's'}). Recurring ${theme} themes often reflect what's occupying your waking mind right now.`,
      suggestion: `Notice when ${theme} surfaces during the day — a short reflection before bed can help your mind settle.`,
    };
  }

  async *chat(messages: ChatTurn[], ragContext: RagHit[]): AsyncIterable<string> {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    const reply = !lastUser
      ? DEMO_CHAT_GREETING.content
      : `That's a meaningful thing to reflect on.${
          ragContext.length ? ` It echoes your dream "${ragContext[0].chunkText.slice(0, 28)}…".` : ''
        } What feelings came up for you?`;
    for (const word of reply.split(' ')) yield word + ' ';
  }
}

class MockEmbedder implements Embedder {
  async ensureModel() {}
  async embed(text: string) {
    return hashEmbed(text);
  }
}

class MockRAG implements DreamRAG {
  async index() {}
  async remove() {}
  async clear() {}
  async retrieve(query: string, k = 3): Promise<RagHit[]> {
    const words = query.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
    const scored = DEMO_DREAMS.map((d) => {
      const text = `${d.dream.title} ${d.dream.transcript}`.toLowerCase();
      const score = words.filter((w) => text.includes(w)).length;
      return { dreamId: d.dream.id, chunkText: d.dream.summary ?? d.dream.title ?? '', score };
    });
    const hits = scored.filter((h) => h.score > 0).sort((a, b) => b.score - a.score);
    return (hits.length ? hits : scored).slice(0, k);
  }
}

class MockModelManager implements ModelManager {
  private ready = new Set(MODELS.map((m) => m.id));
  list() {
    return MODELS;
  }
  isReady(id: string) {
    return this.ready.has(id);
  }
  async download(id: string, onProgress?: DownloadProgress) {
    const info = MODELS.find((m) => m.id === id);
    const total = (info?.approxSizeMB ?? 100) * 1_000_000;
    // Emit incremental progress so the onboarding download UI animates (the real
    // ModelManager streams whisper.rn / executorch download bytes the same way).
    const steps = 12;
    for (let i = 1; i <= steps; i++) {
      await sleep(110);
      const received = Math.round((total * i) / steps);
      onProgress?.({ id, received, total, pct: Math.round((i / steps) * 100) });
    }
    this.ready.add(id);
  }
  async delete(id: string) {
    this.ready.delete(id);
  }
}

export function createMockAI(): AISuite {
  return {
    stt: new MockSTT(),
    llm: new MockLLM(),
    embedder: new MockEmbedder(),
    rag: new MockRAG(),
    models: new MockModelManager(),
  };
}
