// The AI capability contracts. Screens depend on these interfaces — never on a
// model or library. On device they are backed by whisper.rn (STT),
// react-native-executorch (LLM + embeddings) and react-native-rag (retrieval);
// on the simulator / in tests / for the demo they are backed by MockManager.
// (per references/rn-capabilities.md)

export type SpeechLanguage = 'en' | 'ko';

export type MemoryKind =
  | 'recurring_theme'
  | 'symbol'
  | 'person'
  | 'place'
  | 'emotion'
  | 'preference';

export interface TagDraft {
  label: string;
  category: 'mood' | 'theme';
  colorKey?: string;
  /** Topic prominence 0–1 (theme tags) — drives the Detail blob size/strength. */
  weight?: number;
}

export interface MemoryUpsert {
  kind: MemoryKind;
  label: string;
  summary: string;
  confidence: number; // 0–1
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface RagHit {
  dreamId: string;
  chunkText: string;
  score: number;
}

export interface ModelInfo {
  id: string;
  kind: 'stt' | 'llm' | 'embedding';
  label: string;
  approxSizeMB: number;
  recommendedMinRamGB: number;
}

export type DownloadProgress = (p: {
  id: string;
  received: number;
  total: number;
  pct: number;
}) => void;

export interface SpeechToText {
  ensureModel(id: string, onProgress?: DownloadProgress): Promise<void>;
  transcribe(
    audioPath: string,
    opts: { language: SpeechLanguage },
  ): Promise<{ text: string; durationSec: number }>;
}

export interface DreamLLM {
  ensureModel(id: string, onProgress?: DownloadProgress): Promise<void>;
  summarize(transcript: string): Promise<{ title: string; summary: string }>;
  extractTags(transcript: string): Promise<TagDraft[]>;
  extractMemories(
    input: { title: string; transcript: string },
    existing: { label: string }[],
  ): Promise<MemoryUpsert[]>;
  /** Writes the reflective body + suggestion for a recent-topics report. Theme counts
   *  are computed by the caller; the LLM only prose-summarizes the window. */
  generateInsight(input: {
    dreams: { title: string; summary: string }[];
    themes: { label: string; count: number }[];
  }): Promise<{ body: string; suggestion: string }>;
  /** Streams the assistant reply token-by-token. */
  chat(messages: ChatTurn[], ragContext: RagHit[]): AsyncIterable<string>;
  unload(): Promise<void>;
}

export interface Embedder {
  ensureModel(id: string, onProgress?: DownloadProgress): Promise<void>;
  embed(text: string): Promise<number[]>;
}

export interface DreamRAG {
  index(dreamId: string, text: string): Promise<void>;
  retrieve(query: string, k?: number): Promise<RagHit[]>;
  /** Drop a dream's vectors (on delete) — keeps the store in sync with SQL. */
  remove(dreamId: string): Promise<void>;
  /** Drop every vector (Settings → Delete My Data) — privacy is the product. */
  clear(): Promise<void>;
}

export interface ModelManager {
  list(): ModelInfo[];
  isReady(id: string): boolean;
  download(id: string, onProgress?: DownloadProgress): Promise<void>;
  /** Remove a downloaded model's files from disk (reclaims space). No-op if absent. */
  delete(id: string): Promise<void>;
}

export interface AISuite {
  stt: SpeechToText;
  llm: DreamLLM;
  embedder: Embedder;
  rag: DreamRAG;
  models: ModelManager;
}
