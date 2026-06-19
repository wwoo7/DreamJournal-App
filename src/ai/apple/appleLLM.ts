// On-device LLM via Apple Foundation Models (iOS 26+). Zero download — the model ships
// with the OS. Structured calls (summarize/tags/memories/insight) use guided generation
// (a JSON schema) plus a JSON system prompt, then defensively parse/coerce. Chat streams
// via the native event bridge, forwarding token deltas. unload() is a no-op (the OS owns
// the model lifecycle). Mind the ~4096-token session context window — keep prompts lean.
import { AppleFoundationModels } from '@react-native-ai/apple';

import type { ChatTurn, DreamLLM, MemoryUpsert, RagHit, TagDraft } from '@/ai/types';

import {
  CHAT_SYSTEM,
  INSIGHT_SYSTEM,
  MEMORIES_SYSTEM,
  SUMMARIZE_SYSTEM,
  TAGS_SYSTEM,
  coerceMemories,
  coerceTags,
  extractJson,
} from '../real/prompts';

type Msg = { role: 'system' | 'user' | 'assistant'; content: string };

export class AppleLLM implements DreamLLM {
  async ensureModel(): Promise<void> {
    // OS-managed; nothing for the app to download.
  }

  // Apple's guided-generation (schema) path fails to deserialize the on-device model's
  // output ("Failed to deserialize a Generable type"), so we prompt for strict JSON and
  // parse defensively instead — the same robust approach as the executorch backend.
  private async complete(system: string, user: string): Promise<string> {
    const parts = await AppleFoundationModels.generateText(
      [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      { maxTokens: 800 },
    );
    return parts
      .filter((p) => p.type === 'text')
      .map((p) => (p as { text: string }).text)
      .join('')
      .trim();
  }

  async summarize(transcript: string): Promise<{ title: string; summary: string }> {
    const j = extractJson<{ title?: string; summary?: string }>(
      await this.complete(SUMMARIZE_SYSTEM, transcript),
    );
    return { title: j?.title?.trim() || 'Untitled dream', summary: j?.summary?.trim() || '' };
  }

  async extractTags(transcript: string): Promise<TagDraft[]> {
    return coerceTags(extractJson(await this.complete(TAGS_SYSTEM, transcript)));
  }

  async extractMemories(input: { title: string; transcript: string }): Promise<MemoryUpsert[]> {
    return coerceMemories(extractJson(await this.complete(MEMORIES_SYSTEM, `${input.title}\n\n${input.transcript}`)));
  }

  async generateInsight(input: {
    dreams: { title: string; summary: string }[];
    themes: { label: string; count: number }[];
  }): Promise<{ body: string; suggestion: string }> {
    const user =
      `Dreams:\n${input.dreams.map((d) => `- ${d.title}: ${d.summary}`).join('\n')}\n\n` +
      `Themes: ${input.themes.map((t) => `${t.label} (${t.count})`).join(', ')}`;
    const j = extractJson<{ body?: string; suggestion?: string }>(await this.complete(INSIGHT_SYSTEM, user));
    return { body: j?.body?.trim() || '', suggestion: j?.suggestion?.trim() || '' };
  }

  async *chat(messages: ChatTurn[], ragContext: RagHit[]): AsyncIterable<string> {
    const ctx = ragContext.length
      ? `\n\nRelevant past dreams:\n${ragContext.map((h) => `- ${h.chunkText}`).join('\n')}`
      : '';
    const msgs: Msg[] = [
      { role: 'system', content: CHAT_SYSTEM + ctx },
      ...messages.map((m) => ({ role: m.role, content: m.content })),
    ];

    // Bridge the native cumulative-snapshot stream into an AsyncIterable of deltas.
    const queue: string[] = [];
    let done = false;
    let error: Error | null = null;
    let last = '';
    let wake: (() => void) | null = null;
    const ping = () => {
      const w = wake;
      wake = null;
      w?.();
    };

    const streamId = AppleFoundationModels.generateStream(msgs, {});
    const subUpdate = AppleFoundationModels.onStreamUpdate((e) => {
      if (e.streamId !== streamId) return;
      const delta = e.content.slice(last.length); // native emits cumulative text
      last = e.content;
      if (delta) {
        queue.push(delta);
        ping();
      }
    });
    const subComplete = AppleFoundationModels.onStreamComplete((e) => {
      if (e.streamId === streamId) {
        done = true;
        ping();
      }
    });
    const subError = AppleFoundationModels.onStreamError((e) => {
      if (e.streamId === streamId) {
        error = new Error(e.error);
        done = true;
        ping();
      }
    });

    try {
      for (;;) {
        if (queue.length) {
          yield queue.shift() as string;
          continue;
        }
        if (done) break;
        await new Promise<void>((resolve) => {
          wake = resolve;
        });
      }
      if (error) throw error;
    } finally {
      subUpdate.remove();
      subComplete.remove();
      subError.remove();
    }
  }

  async unload(): Promise<void> {
    // OS owns the model; nothing to free.
  }
}
