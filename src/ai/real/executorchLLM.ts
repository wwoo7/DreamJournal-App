// Real on-device LLM via react-native-executorch. Powers summarize / tags / memories /
// insight (one-shot JSON) and the analysis chat (streamed). Loads the tier-appropriate
// model lazily and exposes unload()→delete() so the capture pipeline can free RAM
// before Whisper. Streaming is emitted as a single chunk for reliability (token-level
// streaming via setTokenCallback can be layered on after on-device validation).
import { LLMModule, type Message } from 'react-native-executorch';

import { activeLlmId } from '@/ai/activeModels';
import type { ChatTurn, DreamLLM, DownloadProgress, MemoryUpsert, RagHit, TagDraft } from '@/ai/types';

import { LLM_SOURCES, type LlmId } from './catalog';
import {
  CHAT_SYSTEM,
  EXEC_INSIGHT_SYSTEM,
  EXEC_MEMORIES_SYSTEM,
  EXEC_SUMMARIZE_SYSTEM,
  EXEC_TAGS_SYSTEM,
  parseLabeled,
  parseMemoryLines,
  parseTagLines,
} from './prompts';

type LoadedLLM = Awaited<ReturnType<typeof LLMModule.fromModelName>>;

export class ExecutorchLLM implements DreamLLM {
  private llm: LoadedLLM | null = null;
  private loadedId: LlmId | null = null;

  private resolveId(): LlmId {
    return activeLlmId() as LlmId;
  }

  private async ensure(): Promise<LoadedLLM> {
    const id = this.resolveId();
    if (this.llm && this.loadedId === id) return this.llm;
    if (this.llm) this.llm.delete();
    this.llm = await LLMModule.fromModelName(LLM_SOURCES[id] ?? LLM_SOURCES.LFM2_5_1_2B_INSTRUCT);
    this.loadedId = id;
    return this.llm;
  }

  async ensureModel(id: string, onProgress?: DownloadProgress): Promise<void> {
    const source = LLM_SOURCES[id as LlmId];
    if (!source) return;
    const total = 1_200_000_000;
    const m = await LLMModule.fromModelName(source, (p) =>
      onProgress?.({ id, received: Math.round(total * p), total, pct: Math.round(p * 100) }),
    );
    m.delete(); // downloaded + cached on disk; free RAM
  }

  private async oneShot(system: string, user: string): Promise<string> {
    const llm = await this.ensure();
    const messages: Message[] = [
      { role: 'system', content: system },
      { role: 'user', content: user },
    ];
    return llm.generate(messages);
  }

  // Labeled-text prompts (not JSON) — small models follow these reliably; see prompts.ts.
  async summarize(transcript: string): Promise<{ title: string; summary: string }> {
    const raw = await this.oneShot(EXEC_SUMMARIZE_SYSTEM, transcript);
    // Prefer the "Summary:" field; if the model skipped the labels it still produced prose,
    // so fall back to the whole reply (minus a leading Title line) rather than dropping it.
    const summary = parseLabeled(raw, 'Summary') || raw.replace(/^\s*Title:.*(\n|$)/i, '').trim();
    return { title: parseLabeled(raw, 'Title'), summary };
  }

  async extractTags(transcript: string): Promise<TagDraft[]> {
    return parseTagLines(await this.oneShot(EXEC_TAGS_SYSTEM, transcript));
  }

  async extractMemories(input: { title: string; transcript: string }): Promise<MemoryUpsert[]> {
    const raw = await this.oneShot(EXEC_MEMORIES_SYSTEM, `${input.title}\n\n${input.transcript}`);
    return parseMemoryLines(raw);
  }

  async generateInsight(input: {
    dreams: { title: string; summary: string }[];
    themes: { label: string; count: number }[];
  }): Promise<{ body: string; suggestion: string }> {
    const user =
      `Dreams:\n${input.dreams.map((d) => `- ${d.title}: ${d.summary}`).join('\n')}\n\n` +
      `Themes: ${input.themes.map((t) => `${t.label} (${t.count})`).join(', ')}`;
    const raw = await this.oneShot(EXEC_INSIGHT_SYSTEM, user);
    const body = parseLabeled(raw, 'Reflection') || raw.replace(/^\s*Suggestion:[\s\S]*$/i, '').trim();
    return { body, suggestion: parseLabeled(raw, 'Suggestion') };
  }

  async *chat(messages: ChatTurn[], ragContext: RagHit[]): AsyncIterable<string> {
    const llm = await this.ensure();
    const ctx = ragContext.length
      ? `\n\nRelevant past dreams:\n${ragContext.map((h) => `- ${h.chunkText}`).join('\n')}`
      : '';
    const msgs: Message[] = [
      { role: 'system', content: CHAT_SYSTEM + ctx },
      ...messages.map((m) => ({ role: m.role, content: m.content })),
    ];
    const full = await llm.generate(msgs);
    yield full.trim();
  }

  async unload(): Promise<void> {
    if (this.llm) {
      this.llm.delete();
      this.llm = null;
      this.loadedId = null;
    }
  }
}
