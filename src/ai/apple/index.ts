// The Apple Intelligence AI suite (iOS 26+): a MIX — Apple Foundation Models power the
// LLM (summarize/tags/memories/insight/chat) and NLContextualEmbedding powers RAG, both
// zero-download; transcription stays on whisper.rn (proven for EN/KO/auto; Apple's
// SpeechTranscriber needs exact locales and its Korean quality is unverified). This keeps
// the big storage win (the multi-GB LLM → 0) while avoiding Apple STT's locale fragility.
// The RAG vector index is Apple-specific ('dreams-vec-apple') so it never mixes with the
// executorch-embedded index.
import type { AISuite } from '@/ai/types';
import { useProfileStore } from '@/store/useProfileStore';

import { DispatchSTT } from '../dispatchSTT';
import { RealModelManager } from '../real/modelManager';
import { OpSqliteRAG } from '../real/opsqliteRAG';

import { AppleEmbedder, AppleVectorEmbeddings } from './appleEmbedder';
import { AppleLLM } from './appleLLM';

export function createAppleAI(): AISuite {
  const lang = useProfileStore.getState().spokenLanguage === 'ko' ? 'ko' : 'en';
  return {
    stt: new DispatchSTT(), // whisper.rn by default; Apple Speech if chosen in Settings
    llm: new AppleLLM(),
    embedder: new AppleEmbedder(),
    rag: new OpSqliteRAG({
      storeName: 'dreams-vec-apple', // Apple NLContextualEmbedding index (separate space)
      makeEmbeddings: () => new AppleVectorEmbeddings(lang),
    }),
    models: new RealModelManager(),
  };
}
