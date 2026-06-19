// Real RAG: an op-sqlite (libSQL) vector store. The embedder is injected (executorch on
// the fallback path, Apple NLContextualEmbedding on the Apple path) and LOCKED to its own
// store name — vectors from different embedders have different dims/spaces and must never
// mix. Requires `"op-sqlite": { "libsql": true }` in package.json or the native vector
// funcs are absent.
import { OPSQLiteVectorStore } from '@react-native-rag/op-sqlite';
import type { Embeddings } from 'react-native-rag';

import type { DreamRAG, RagHit } from '@/ai/types';

export interface OpSqliteRAGConfig {
  /** Distinct per embedder so EN/Apple/executorch vectors never share an index. */
  storeName: string;
  makeEmbeddings: () => Embeddings;
}

export class OpSqliteRAG implements DreamRAG {
  private store: OPSQLiteVectorStore | null = null;

  constructor(private readonly config: OpSqliteRAGConfig) {}

  private async ensure(): Promise<OPSQLiteVectorStore> {
    if (this.store) return this.store;
    const embeddings = this.config.makeEmbeddings();
    this.store = await new OPSQLiteVectorStore({ name: this.config.storeName, embeddings }).load();
    return this.store;
  }

  async index(dreamId: string, text: string): Promise<void> {
    const store = await this.ensure();
    try {
      await store.add({ id: dreamId, document: text });
    } catch {
      // id already exists (re-index after edit) → update in place.
      await store.update({ id: dreamId, document: text });
    }
  }

  async retrieve(query: string, k = 3): Promise<RagHit[]> {
    const store = await this.ensure();
    const hits = await store.query({ queryText: query, nResults: k });
    return hits.map((h) => ({ dreamId: h.id, chunkText: h.document ?? '', score: h.similarity }));
  }

  async remove(dreamId: string): Promise<void> {
    const store = await this.ensure();
    await store.delete({ predicate: (d) => d.id === dreamId });
  }

  async clear(): Promise<void> {
    const store = await this.ensure();
    await store.deleteVectorStore();
    this.store = null;
  }
}
