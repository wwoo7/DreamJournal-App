// The real device-backed AI suite (whisper.rn + react-native-executorch + react-native-rag
// over op-sqlite). Selected by getAI() on a real dev build; the simulator/tests/Demo mode
// use the mock. initExecutorch (required once, 0.9.x) runs lazily on first real use.
import { ExecuTorchEmbeddings } from '@react-native-rag/executorch';
import { initExecutorch, isAvailable, models } from 'react-native-executorch';
import { ExpoResourceFetcher } from 'react-native-executorch-expo-resource-fetcher';

import type { AISuite } from '@/ai/types';
import { useProfileStore } from '@/store/useProfileStore';

import { DispatchSTT } from '../dispatchSTT';

import { ExecutorchEmbedder } from './executorchEmbedder';
import { ExecutorchLLM } from './executorchLLM';
import { RealModelManager } from './modelManager';
import { OpSqliteRAG } from './opsqliteRAG';

let initialized = false;
function ensureInit(): void {
  if (initialized) return;
  initExecutorch({ resourceFetcher: ExpoResourceFetcher });
  initialized = true;
}

/** True only in a dev build with the native executorch module linked (false on sim/Expo Go/node). */
export function isRealAvailable(): boolean {
  return isAvailable === true;
}

export function createRealAI(): AISuite {
  ensureInit();
  return {
    stt: new DispatchSTT(),
    llm: new ExecutorchLLM(),
    embedder: new ExecutorchEmbedder(),
    rag: new OpSqliteRAG({
      storeName: 'dreams-vec', // executorch MiniLM index (384-dim)
      makeEmbeddings: () => {
        // Korean → multilingual MiniLM (e5 isn't in the executorch registry); else English MiniLM.
        const ko = useProfileStore.getState().spokenLanguage === 'ko';
        const src = ko
          ? models.text_embedding.paraphrase_multilingual_minilm_l12_v2()
          : models.text_embedding.all_minilm_l6_v2();
        return new ExecuTorchEmbeddings({ modelSource: src.modelSource, tokenizerSource: src.tokenizerSource });
      },
    }),
    models: new RealModelManager(),
  };
}
