import * as Device from 'expo-device';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect, useState } from 'react';
import { Alert, Linking } from 'react-native';

import { aiBackend, getAI } from '@/ai';
import { appleSttAvailable } from '@/ai/apple/appleSTT';
import { MODEL_CARDS } from '@/ai/real/catalog';
import { modelExistsOnDisk } from '@/ai/real/modelFiles';
import { usePalette } from '@/design/theme';
import { pickSttModel, resolveLlmId } from '@/engines';
import { ModelsView, type ManagedModelRow, type ModelGroup } from '@/screens/ModelsView';
import { useModelStore } from '@/store/useModelStore';

type Busy = { id: string; pct: number | null; deleting?: boolean } | null;

const KIND_LABEL: Record<string, string> = { stt: 'Speech-to-text', llm: 'Analysis', embedding: 'Embeddings' };
const formatSize = (mb: number) => (mb >= 1000 ? `${(mb / 1000).toFixed(2)} GB` : `${mb} MB`);

// Container for the "Manage on-device AI" screen. Lists the models the active backend uses,
// reads real on-disk status, and wires download / re-download / delete / model-card.
export default function ModelsScreen() {
  const palette = usePalette();
  const tier = useModelStore((s) => s.selectedModelTier);
  const sttEngine = useModelStore((s) => s.sttEngine);
  const setSttEngine = useModelStore((s) => s.setSttEngine);
  const overrideStt = useModelStore((s) => s.activeStt);
  const overrideLlm = useModelStore((s) => s.activeLlm);
  const ai = getAI();
  const backend = aiBackend();
  const catalog = ai.models.list();

  const [disk, setDisk] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<Busy>(null);

  const ramGB = (Device.totalMemory ?? 8e9) / 1e9;
  // Active = the manual override (the user's explicit choice) else the RAM auto-pick.
  // When Apple Dictation is the engine, no Whisper model is "active".
  const activeStt =
    backend !== 'mock' && sttEngine !== 'apple' ? overrideStt ?? pickSttModel(ramGB) : null;
  const activeLlm = backend === 'executorch' ? overrideLlm ?? resolveLlmId(ramGB, tier) : null;
  const activeEmbed = backend === 'executorch' ? 'all-MiniLM-L6-v2' : null;

  // Disk status is read in an effect; actions bump `refreshTick` to re-read (no useCallback,
  // so there's no manual memoization for the React Compiler to preserve).
  const [refreshTick, setRefreshTick] = useState(0);
  const refresh = () => setRefreshTick((t) => t + 1);

  useEffect(() => {
    let active = true;
    void (async () => {
      if (backend === 'mock') {
        if (active) setDisk({});
        return;
      }
      const entries = await Promise.all(
        catalog.map(async (m) => [m.id, await modelExistsOnDisk(m.id)] as const),
      );
      // Async disk read; setState lands after the await (no cascading render).
      if (active) setDisk(Object.fromEntries(entries));
    })();
    return () => {
      active = false;
    };
  }, [backend, catalog, refreshTick]);

  const runDownload = async (id: string) => {
    setBusy({ id, pct: 0 });
    await activateKeepAwakeAsync('model-manage');
    try {
      await ai.models.download(id, ({ pct }) => setBusy({ id, pct }));
    } catch {
      Alert.alert('Download failed', 'Check your connection and free space, then try again.');
    } finally {
      deactivateKeepAwake('model-manage');
      setBusy(null);
      refresh();
    }
  };

  const onDownload = (id: string) => void runDownload(id);

  // Make a downloaded model the active one (overrides the RAM auto-pick) for its role.
  // If it needs more RAM than the device has, warn first — it may OOM during a capture
  // (better odds when paired with Apple Dictation, which runs out-of-process).
  const onActivate = (id: string) => {
    const m = catalog.find((x) => x.id === id);
    if (!m) return;
    const apply = () => {
      if (m.kind === 'stt') useModelStore.getState().setActiveStt(id);
      else if (m.kind === 'llm') useModelStore.getState().setActiveLlm(id);
    };
    if (m.recommendedMinRamGB > ramGB) {
      Alert.alert(
        'Activate anyway?',
        `${m.label.split(' · ').slice(-1)[0]} may need more RAM than this device has and could crash during a dream. Pairing it with Apple Dictation (which runs out-of-process) frees memory and improves the odds.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Activate anyway', onPress: apply },
        ],
      );
    } else {
      apply();
    }
  };

  const onDelete = (id: string) =>
    Alert.alert('Delete model?', 'Frees the storage. It re-downloads automatically the next time it’s needed.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setBusy({ id, pct: null, deleting: true });
          try {
            await ai.models.delete(id);
            // Drop a stale activation so we fall back to the auto-pick.
            const s = useModelStore.getState();
            if (s.activeStt === id) s.setActiveStt(undefined);
            if (s.activeLlm === id) s.setActiveLlm(undefined);
          } finally {
            setBusy(null);
            await refresh();
          }
        },
      },
    ]);

  const onOpenCard = (id: string) => {
    const url = MODEL_CARDS[id];
    if (url) void Linking.openURL(url);
  };

  const toRow = (m: (typeof catalog)[number]): ManagedModelRow => {
    const active = m.id === activeStt || m.id === activeLlm || m.id === activeEmbed;
    const downloaded = !!disk[m.id];
    const isBusy = busy?.id === m.id;
    return {
      id: m.id,
      title: m.label.split(' · ').slice(-1)[0] ?? m.label,
      meta: `${formatSize(m.approxSizeMB)} · ${KIND_LABEL[m.kind] ?? m.kind}`,
      status: active ? 'active' : downloaded ? 'downloaded' : 'available',
      pct: isBusy && !busy?.deleting ? busy?.pct ?? 0 : null,
      deleting: isBusy && !!busy?.deleting,
      hasCard: !!MODEL_CARDS[m.id],
      // Block models that need more RAM than this device has — loading them would OOM.
      tooLarge: backend === 'executorch' && m.recommendedMinRamGB > ramGB,
    };
  };

  const byKind = (kind: string) => catalog.filter((m) => m.kind === kind).map(toRow);

  let groups: ModelGroup[];
  if (backend === 'mock') {
    groups = [
      {
        role: 'On-device models',
        note: 'Demo mode uses a built-in mock — there are no models to download or manage.',
        models: [],
      },
    ];
  } else if (backend === 'apple') {
    groups = [
      { role: 'Speech-to-text', models: byKind('stt') },
      {
        role: 'Analysis & embeddings',
        note: 'Runs on Apple Intelligence — built-in, no download or storage.',
        models: [],
      },
    ];
  } else {
    groups = [
      { role: 'Speech-to-text', models: byKind('stt') },
      { role: 'Analysis (LLM)', models: byKind('llm') },
      { role: 'Embeddings (RAG)', models: byKind('embedding') },
    ];
  }

  const backendLabel =
    backend === 'apple'
      ? 'Apple Intelligence + Whisper'
      : backend === 'executorch'
        ? 'On-device (Whisper + executorch)'
        : 'Demo (mock)';
  const storageUsed = formatSize(
    catalog.filter((m) => disk[m.id]).reduce((sum, m) => sum + m.approxSizeMB, 0),
  );

  return (
    <ModelsView
      backendLabel={backendLabel}
      storageUsed={storageUsed}
      groups={groups}
      busy={busy != null}
      palette={palette}
      sttEngine={backend !== 'mock' ? sttEngine : undefined}
      appleSttAvailable={appleSttAvailable('en-US')}
      onSelectSttEngine={backend !== 'mock' ? setSttEngine : undefined}
      onDownload={onDownload}
      onActivate={onActivate}
      onDelete={onDelete}
      onOpenCard={onOpenCard}
    />
  );
}
