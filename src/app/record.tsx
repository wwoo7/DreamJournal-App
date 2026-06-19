import { router } from 'expo-router';

import { useRecorder } from '@/audio';
import { usePalette } from '@/design/theme';
import { RecordView } from '@/screens/RecordView';

// Record container — drives the recorder, then hands the temp audio to Processing.
export default function RecordScreen() {
  const palette = usePalette();
  const { elapsedSec, amplitudes, stop } = useRecorder();

  const onStop = async () => {
    const { uri, durationSec } = await stop();
    router.replace({ pathname: '/processing', params: { uri, durationSec: String(durationSec) } });
  };

  return (
    <RecordView elapsedSec={elapsedSec} amplitudes={amplitudes} palette={palette} onStop={onStop} />
  );
}
