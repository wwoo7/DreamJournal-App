// Presentational Processing screen — the automatic enrich pipeline's progress.
// No mockup for this state; designed on-brand in the Record gradient family.
import { LinearGradient } from 'expo-linear-gradient';
import { useKeepAwake } from 'expo-keep-awake';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { CapturePhase } from '@/capture/enrichDream';
import { ProgressBar, Txt } from '@/components';
import type { Palette } from '@/design/tokens';

const LABEL: Record<CapturePhase, string> = {
  downloading: 'Downloading on-device AI…',
  transcribing: 'Transcribing your dream…',
  summarizing: 'Writing a summary…',
  reflecting: 'Finding themes & memories…',
  saving: 'Saving to your archive…',
};
// The four pipeline phases shown as progress dots. 'downloading' is a one-time pre-step
// (only on a first capture that still needs models) and shows a % bar instead of dots.
const ORDER: CapturePhase[] = ['transcribing', 'summarizing', 'reflecting', 'saving'];

export function ProcessingView({
  phase,
  palette,
  downloadPct,
}: {
  phase: CapturePhase;
  palette: Palette;
  downloadPct?: number;
}) {
  useKeepAwake(); // hold the screen on through download → transcribe → summarize → save
  const reached = ORDER.indexOf(phase);
  return (
    <LinearGradient
      colors={palette.gradients.record}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={{ flex: 1 }}
    >
      <SafeAreaView
        edges={['top', 'bottom']}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 }}
        testID="processing-screen"
      >
        <Txt
          variant="prompt"
          style={{ textAlign: 'center' }}
          accessibilityLiveRegion="polite"
          testID="processing-phase"
        >
          {LABEL[phase]}
        </Txt>
        {phase === 'downloading' ? (
          <View style={{ marginTop: 22, width: '100%', maxWidth: 260, gap: 10 }}>
            <ProgressBar pct={downloadPct ?? 0} color={palette.ink} trackColor={palette.hairline} />
            <Txt variant="micro" style={{ textAlign: 'center' }}>
              {`${Math.round(downloadPct ?? 0)}% · one-time setup, then fully offline`}
            </Txt>
          </View>
        ) : (
          <View style={{ marginTop: 28, flexDirection: 'row', gap: 8 }}>
            {ORDER.map((p, i) => (
              <View
                key={p}
                style={{
                  height: 6,
                  width: 32,
                  borderRadius: 999,
                  backgroundColor: i <= reached ? palette.ink : palette.hairline,
                }}
              />
            ))}
          </View>
        )}
      </SafeAreaView>
    </LinearGradient>
  );
}
