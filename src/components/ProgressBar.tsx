// Thin rounded progress track + fill (0–100) — on-device model download progress.
import { View } from 'react-native';

export interface ProgressBarProps {
  pct: number;
  color: string;
  trackColor: string;
  testID?: string;
}

export function ProgressBar({ pct, color, trackColor, testID }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <View
      testID={testID}
      style={{ height: 8, borderRadius: 999, backgroundColor: trackColor, overflow: 'hidden' }}
    >
      <View style={{ height: '100%', width: `${clamped}%`, backgroundColor: color, borderRadius: 999 }} />
    </View>
  );
}
