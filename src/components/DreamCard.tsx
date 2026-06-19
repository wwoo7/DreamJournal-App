// A dream as a card: date · mood tags · title. Used for the Home archive peek
// (tags beside the date) and the Archive list (tags below the title).
import { Pressable, View } from 'react-native';

import { formatDreamDate } from '@/engines';
import { haptics } from '@/lib/haptics';

import { Card } from './Card';
import { TagDots, type DotTag } from './TagDots';
import { Txt } from './Txt';

export interface DreamCardProps {
  title: string;
  recordedAt: number;
  moodTags: DotTag[];
  onPress?: () => void;
  tagsBelow?: boolean;
  testID?: string;
}

export function DreamCard({
  title,
  recordedAt,
  moodTags,
  onPress,
  tagsBelow = false,
  testID,
}: DreamCardProps) {
  return (
    <Pressable
      onPress={
        onPress
          ? () => {
              haptics.selection();
              onPress();
            }
          : undefined
      }
      accessibilityRole="button"
      testID={testID}
    >
      <Card className="gap-1.5 p-4">
        {tagsBelow ? (
          <>
            <Txt variant="micro">{formatDreamDate(recordedAt)}</Txt>
            <Txt variant="title">{title}</Txt>
            {moodTags.length > 0 && <TagDots tags={moodTags} />}
          </>
        ) : (
          <>
            <View className="flex-row items-center justify-between">
              <Txt variant="micro">{formatDreamDate(recordedAt)}</Txt>
              {moodTags.length > 0 && <TagDots tags={moodTags} />}
            </View>
            <Txt variant="title">{title}</Txt>
          </>
        )}
      </Card>
    </Pressable>
  );
}
