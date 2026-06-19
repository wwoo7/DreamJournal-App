// Whisper model file download (with progress) + on-disk path resolution. Uses the
// legacy expo-file-system API for createDownloadResumable's byte progress (the brief's
// onboarding download UI needs it). Models live under documentDirectory/models/.
import * as LegacyFS from 'expo-file-system/legacy';

import { executorchSourceUrls, WHISPER_FILES } from './catalog';

const MODEL_DIR = `${LegacyFS.documentDirectory}models/`;
// react-native-executorch caches .pte + tokenizer files here (see its ResourceFetcher).
const RNE_DIR = `${LegacyFS.documentDirectory}react-native-executorch/`;

/** Replicates react-native-executorch's on-disk filename: the full URL, scheme + fragment
 *  stripped, every non-[A-Za-z0-9._-] char → '_' (so each URL maps to a unique file). */
function executorchFilename(url: string): string {
  const noScheme = url.replace(/^https?:\/\//, '');
  const noFragment = noScheme.split('#')[0] ?? noScheme;
  return noFragment.replace(/[^a-zA-Z0-9._-]/g, '_');
}

/** Returns the local file:// path for a whisper model if already downloaded, else null. */
export async function whisperModelPath(id: string): Promise<string | null> {
  const spec = WHISPER_FILES[id];
  if (!spec) return null;
  const dest = `${MODEL_DIR}${spec.file}`;
  const info = await LegacyFS.getInfoAsync(dest);
  return info.exists ? dest : null;
}

/** True if the model's weights are on disk (whisper .bin or the executorch .pte). Checks
 *  the real files, so it reflects models RAG downloaded out-of-band (the embedder). */
export async function modelExistsOnDisk(id: string): Promise<boolean> {
  if (WHISPER_FILES[id]) return (await whisperModelPath(id)) != null;
  const [modelUrl] = executorchSourceUrls(id);
  if (!modelUrl) return false;
  const info = await LegacyFS.getInfoAsync(`${RNE_DIR}${executorchFilename(modelUrl)}`);
  return info.exists;
}

/** Delete a model's files from disk (reclaims space). Whisper → the .bin; executorch →
 *  the .pte + tokenizer files. Idempotent (no-op if already gone). */
export async function deleteModelFiles(id: string): Promise<void> {
  const whisper = WHISPER_FILES[id];
  if (whisper) {
    await LegacyFS.deleteAsync(`${MODEL_DIR}${whisper.file}`, { idempotent: true });
    return;
  }
  for (const url of executorchSourceUrls(id)) {
    await LegacyFS.deleteAsync(`${RNE_DIR}${executorchFilename(url)}`, { idempotent: true });
  }
}

/** Download a whisper GGML model, reporting 0..100 progress. Idempotent. */
export async function downloadWhisperModel(id: string, onPct: (pct: number) => void): Promise<string> {
  const spec = WHISPER_FILES[id];
  if (!spec) throw new Error(`unknown whisper model: ${id}`);
  const dest = `${MODEL_DIR}${spec.file}`;
  const info = await LegacyFS.getInfoAsync(dest);
  if (info.exists) {
    onPct(100);
    return dest;
  }
  await LegacyFS.makeDirectoryAsync(MODEL_DIR, { intermediates: true });
  const dl = LegacyFS.createDownloadResumable(spec.url, dest, {}, (p) => {
    const pct = p.totalBytesExpectedToWrite > 0
      ? Math.round((p.totalBytesWritten / p.totalBytesExpectedToWrite) * 100)
      : 0;
    onPct(pct);
  });
  const res = await dl.downloadAsync();
  if (!res) throw new Error('whisper model download failed');
  onPct(100);
  return res.uri;
}
