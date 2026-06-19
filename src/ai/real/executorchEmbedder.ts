// Real text embeddings via react-native-executorch (all-MiniLM-L6-v2, 384-dim). Part of
// the AISuite for completeness; the RAG store does its own embedding internally, so this
// is rarely called directly. Lazy-load; delete() frees RAM.
import { ALL_MINILM_L6_V2, TextEmbeddingsModule } from 'react-native-executorch';

import type { DownloadProgress, Embedder } from '@/ai/types';

type LoadedEmbedder = Awaited<ReturnType<typeof TextEmbeddingsModule.fromModelName>>;

export class ExecutorchEmbedder implements Embedder {
  private mod: LoadedEmbedder | null = null;

  async ensureModel(id: string, onProgress?: DownloadProgress): Promise<void> {
    if (this.mod) return;
    const total = 90_000_000;
    this.mod = await TextEmbeddingsModule.fromModelName(ALL_MINILM_L6_V2, (p) =>
      onProgress?.({ id, received: Math.round(total * p), total, pct: Math.round(p * 100) }),
    );
  }

  async embed(text: string): Promise<number[]> {
    if (!this.mod) this.mod = await TextEmbeddingsModule.fromModelName(ALL_MINILM_L6_V2);
    return Array.from(await this.mod.forward(text));
  }

  async unload(): Promise<void> {
    this.mod?.delete();
    this.mod = null;
  }
}
