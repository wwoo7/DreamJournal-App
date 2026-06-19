// On-device text embeddings via Apple's NaturalLanguage contextual embeddings (iOS 17+),
// exposed by @react-native-ai/apple. Zero download (OS-managed assets) and multilingual
// (handles Korean). Two shapes: AppleEmbedder satisfies our Embedder interface, and
// AppleVectorEmbeddings adapts the same source to the op-sqlite vector store's contract.
import { AppleEmbeddings } from '@react-native-ai/apple';

import type { Embedder } from '@/ai/types';
import { useProfileStore } from '@/store/useProfileStore';

/** Apple embedding locale for the user's spoken language (CJK model handles Korean). */
export function appleEmbedLanguage(): string {
  return useProfileStore.getState().spokenLanguage === 'ko' ? 'ko' : 'en';
}

export class AppleEmbedder implements Embedder {
  async ensureModel(): Promise<void> {
    await AppleEmbeddings.prepare(appleEmbedLanguage());
  }

  async embed(text: string): Promise<number[]> {
    const [vec] = await AppleEmbeddings.generateEmbeddings([text], appleEmbedLanguage());
    return vec ?? [];
  }
}

/** Adapts Apple embeddings to the @react-native-rag Embeddings contract (load/embed/unload). */
export class AppleVectorEmbeddings {
  constructor(private readonly language: string) {}

  async load(): Promise<this> {
    await AppleEmbeddings.prepare(this.language);
    return this;
  }

  async embed(text: string): Promise<number[]> {
    const [vec] = await AppleEmbeddings.generateEmbeddings([text], this.language);
    return vec ?? [];
  }

  async unload(): Promise<void> {
    // OS-managed; nothing to free.
  }
}
