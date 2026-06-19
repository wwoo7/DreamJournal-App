// "Topics" — soft radial-gradient blobs sized by tag weight, arranged in a centered
// wrap. Tap a topic to see the dreams that share it. (Was a matter-js physics field;
// simplified to a static, tappable layout.)
import { Pressable, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { haptics } from '@/lib/haptics';

import { Txt } from './Txt';

export interface BlobTopic {
  label: string;
  color: string;
  weight: number; // 0–1
}

export function TopicBlobField({
  topics,
  onTopicPress,
}: {
  topics: BlobTopic[];
  onTopicPress?: (label: string) => void;
}) {
  return (
    <View
      style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 10 }}
      testID="topic-blobs"
    >
      {topics.map((t, i) => {
        const w = Math.max(0.2, Math.min(1, t.weight));
        const d = Math.round((78 + w * 70) * 1.3); // ~101–192px diameter by prominence
        const r = d / 2;
        const peak = 0.55 + 0.35 * w;
        return (
          <Pressable
            key={t.label + i}
            onPress={
              onTopicPress
                ? () => {
                    haptics.selection();
                    onTopicPress(t.label);
                  }
                : undefined
            }
            accessibilityRole={onTopicPress ? 'button' : undefined}
            accessibilityLabel={`Topic ${t.label}`}
            testID={`topic-blob-${i}`}
            style={{ width: d, height: d, alignItems: 'center', justifyContent: 'center' }}
          >
            <Svg width={d} height={d} style={{ position: 'absolute' }}>
              <Defs>
                <RadialGradient id={`topic-g${i}`} cx="50%" cy="50%" r="50%">
                  <Stop offset="0%" stopColor={t.color} stopOpacity={peak} />
                  <Stop offset="55%" stopColor={t.color} stopOpacity={peak * 0.45} />
                  <Stop offset="100%" stopColor={t.color} stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Circle cx={r} cy={r} r={r} fill={`url(#topic-g${i})`} />
            </Svg>
            <Txt variant="callout" className="text-ink" style={{ textAlign: 'center' }}>
              {t.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
