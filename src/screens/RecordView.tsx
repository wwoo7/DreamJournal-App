// Presentational Record screen — full-screen vertical gradient, prompt, live
// waveform, and a single recording-control capsule (stop button + timer). Layout
// uses explicit styles (NativeWind padding/radius classes don't apply on this
// gradient subtree); data + palette arrive as props for deterministic snapshots.
import { LinearGradient } from 'expo-linear-gradient';
import { useKeepAwake } from 'expo-keep-awake';
import { useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GlassButton, Txt, Waveform } from '@/components';
import type { Palette } from '@/design/tokens';
import { formatDuration } from '@/engines';

export interface RecordViewProps {
  elapsedSec: number;
  amplitudes: number[];
  palette: Palette;
  onStop: () => void;
}

export function RecordView({ elapsedSec, amplitudes, palette, onStop }: RecordViewProps) {
  useKeepAwake(); // don't let the device sleep mid-recording
  const { width } = useWindowDimensions();
  return (
    <LinearGradient
      colors={palette.gradients.record}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={{ flex: 1 }}
    >
      <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, alignItems: 'center' }} testID="record-screen">
        <View style={{ marginTop: 104 }}>
          <Txt variant="prompt">Recording your dream...</Txt>
        </View>

        <View style={{ flex: 1, justifyContent: 'center' }}>
          <Waveform
            amplitudes={amplitudes}
            color={palette.wave.record}
            width={width * 0.82}
            height={140}
            testID="record-waveform"
          />
        </View>

        <View style={{ marginBottom: 56 }}>
          <GlassButton
            onPress={onStop}
            accessibilityLabel="Stop recording"
            testID="record-stop"
            radius={999}
            glassEffectStyle="clear"
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 16,
              paddingLeft: 8,
              paddingRight: 30,
              paddingVertical: 8,
            }}
          >
            <View
              style={{
                width: 58,
                height: 58,
                borderRadius: 29,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: palette.ink,
              }}
            >
              <View style={{ width: 21, height: 21, borderRadius: 6, backgroundColor: palette.paper }} />
            </View>
            <Txt variant="title" className="text-ink">
              {formatDuration(elapsedSec)}
            </Txt>
          </GlassButton>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}
