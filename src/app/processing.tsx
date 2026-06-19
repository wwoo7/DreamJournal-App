import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

import { aiBackend } from '@/ai';
import { enrichDream, ModelDownloadError, type CapturePhase } from '@/capture/enrichDream';
import { usePalette } from '@/design/theme';
import { ProcessingView } from '@/screens/ProcessingView';
import { useProfileStore } from '@/store/useProfileStore';

// Processing container — runs the automatic enrich pipeline, then dismisses back to
// Home, where the new dream now appears as the latest peek + in the archive.
export default function ProcessingScreen() {
  const palette = usePalette();
  const { uri, durationSec } = useLocalSearchParams<{ uri: string; durationSec: string }>();
  const spokenLanguage = useProfileStore((s) => s.spokenLanguage);
  const [phase, setPhase] = useState<CapturePhase>('transcribing');
  const [downloadPct, setDownloadPct] = useState<number | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    const dismiss = () => {
      // Close the capture flow back to Home (where the new dream now appears).
      if (router.canDismiss()) router.dismissAll();
      else router.replace('/new');
    };
    const measured = Number(durationSec);
    void enrichDream({
      audioPath: uri ?? 'mock://capture.m4a',
      language: spokenLanguage,
      measuredDurationSec: Number.isFinite(measured) && measured > 0 ? measured : undefined,
      onPhase: (p) => {
        if (!cancelled) setPhase(p);
      },
      onProgress: (pct) => {
        if (!cancelled) setDownloadPct(pct);
      },
    })
      .then(() => {
        if (!cancelled) dismiss();
      })
      .catch((err: unknown) => {
        // Never strand the user on Processing: surface the failure and return Home.
        if (cancelled) return;
        if (__DEV__) {
          const e = err as { message?: string; code?: string; name?: string };
          console.warn(
            `[capture] enrich FAILED on backend="${aiBackend()}" — ` +
              `${e?.name ?? ''} ${e?.code ?? ''} ${e?.message ?? String(err)}`,
            err,
          );
        }
        if (err instanceof ModelDownloadError) {
          Alert.alert(
            'Couldn’t set up on-device AI',
            'Downloading the AI models failed — check your connection and free space, then try again.',
          );
        } else {
          Alert.alert('Couldn’t save your dream', 'Something went wrong while processing it. Please try again.');
        }
        dismiss();
      });
    return () => {
      cancelled = true;
    };
  }, [uri, durationSec, spokenLanguage]);

  return <ProcessingView phase={phase} palette={palette} downloadPct={downloadPct} />;
}
