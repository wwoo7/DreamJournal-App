// Real model manager: the catalog the onboarding/Settings UI renders, plus download
// dispatch by id (Whisper → file download; executorch LLM/embedding → fetch files) and
// delete (reclaim disk). Downloads NEVER instantiate the model — loading a multi-hundred-MB
// model on a 4 GB device OOM-kills the app; it loads later, one at a time, during capture.
// "downloaded" state is tracked in the model store (MMKV), mirrored against the disk.
import { ResourceFetcher } from 'react-native-executorch';

import type { DownloadProgress, ModelInfo, ModelManager } from '@/ai/types';
import { useModelStore } from '@/store/useModelStore';

import { executorchSourceUrls, REAL_MODELS, WHISPER_FILES } from './catalog';
import { deleteModelFiles, downloadWhisperModel } from './modelFiles';

export class RealModelManager implements ModelManager {
  list(): ModelInfo[] {
    return REAL_MODELS;
  }

  isReady(id: string): boolean {
    return useModelStore.getState().downloadedModels.includes(id);
  }

  async download(id: string, onProgress?: DownloadProgress): Promise<void> {
    const info = REAL_MODELS.find((m) => m.id === id);
    const total = (info?.approxSizeMB ?? 100) * 1_000_000;
    if (WHISPER_FILES[id]) {
      await downloadWhisperModel(id, (pct) =>
        onProgress?.({ id, received: Math.round((total * pct) / 100), total, pct }),
      );
    } else {
      // executorch LLM/embedding: fetch the .pte + tokenizer files WITHOUT loading the model
      // into the runtime (download must never allocate the model — that's the 4 GB OOM).
      const urls = executorchSourceUrls(id);
      if (urls.length) {
        await ResourceFetcher.fetch(
          (p) => onProgress?.({ id, received: Math.round(total * p), total, pct: Math.round(p * 100) }),
          ...urls,
        );
      }
    }
    useModelStore.getState().markDownloaded(id);
  }

  async delete(id: string): Promise<void> {
    await deleteModelFiles(id);
    useModelStore.getState().unmarkDownloaded(id);
  }
}
