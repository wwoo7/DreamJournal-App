// Mood tags as colored dots + lowercase labels (archive cards / Home peek).
// Colors are resolved deterministically from the active palette.
import { View } from 'react-native';

import { usePalette } from '@/design/theme';
import { tagColor } from '@/engines';

import { Txt } from './Txt';

export interface DotTag {
  id: string;
  label: string;
  category: 'mood' | 'theme';
  colorKey?: string | null;
}

export function MoodDot({ tag, size = 8 }: { tag: DotTag; size?: number }) {
  const palette = usePalette();
  return (
    <View
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: tagColor(tag, palette) }}
    />
  );
}

export function TagDots({ tags }: { tags: DotTag[] }) {
  return (
    <View className="flex-row flex-wrap items-center gap-x-3 gap-y-1">
      {tags.map((tag) => (
        <View key={tag.id} className="flex-row items-center gap-1.5">
          <MoodDot tag={tag} />
          <Txt variant="micro" className="lowercase">
            {tag.label}
          </Txt>
        </View>
      ))}
    </View>
  );
}
