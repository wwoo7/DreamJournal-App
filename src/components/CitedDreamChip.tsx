// A RAG-cited dream surfaced under an assistant reply — tap to open that dream. A
// liquid-glass pill; the "↳" marks it as a source the answer drew on.
import { GlassButton } from './Glass';
import { Txt } from './Txt';

export interface CitedDreamChipProps {
  title: string;
  onPress?: () => void;
  testID?: string;
}

export function CitedDreamChip({ title, onPress, testID }: CitedDreamChipProps) {
  return (
    <GlassButton
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={`Open dream: ${title}`}
      testID={testID}
      radius={999}
      style={{ paddingHorizontal: 12, paddingVertical: 6 }}
    >
      <Txt variant="micro" className="text-ink-soft">
        ↳ {title}
      </Txt>
    </GlassButton>
  );
}
