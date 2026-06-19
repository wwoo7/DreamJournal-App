// Presentational Dream Archive — chronological list of dream cards, or an empty state.
// The title collapses on scroll (CollapsingScreen). Data arrives as props.
import { View } from 'react-native';

import { CollapsingScreen, DreamCard, type DotTag, EmptyState } from '@/components';

export interface ArchiveDream {
  id: string;
  title: string;
  recordedAt: number;
  moodTags: DotTag[];
}

export interface ArchiveViewProps {
  dreams: ArchiveDream[];
  onOpen: (id: string) => void;
}

export function ArchiveView({ dreams, onOpen }: ArchiveViewProps) {
  return (
    <CollapsingScreen title="Dream Archive" testID="archive-screen">
      {dreams.length === 0 ? (
        <View style={{ height: 380, justifyContent: 'center' }}>
          <EmptyState
            title="No dreams yet"
            subtitle="Record your first dream to start your archive."
            testID="archive-empty"
          />
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          {dreams.map((item) => (
            <DreamCard
              key={item.id}
              title={item.title}
              recordedAt={item.recordedAt}
              moodTags={item.moodTags}
              tagsBelow
              onPress={() => onOpen(item.id)}
              testID={`dream-${item.id}`}
            />
          ))}
        </View>
      )}
    </CollapsingScreen>
  );
}
