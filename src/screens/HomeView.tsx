// Presentational Home. All data arrives as props so it renders deterministically in a
// snapshot test (no DB, no clock, no model). The greeting is the collapsing large title.
import { View } from 'react-native';

import { ArrowLink, CollapsingScreen, DreamCard, GradientCard, Txt, type DotTag } from '@/components';

export interface HomeViewProps {
  greeting: string;
  insightBody?: string;
  latest?: { id: string; title: string; recordedAt: number; moodTags: DotTag[] };
  onRecord: () => void;
  onLearnMore: () => void;
  onExploreArchive: () => void;
  onOpenDream: (id: string) => void;
}

export function HomeView({
  greeting,
  insightBody,
  latest,
  onRecord,
  onLearnMore,
  onExploreArchive,
  onOpenDream,
}: HomeViewProps) {
  return (
    <CollapsingScreen title={greeting} testID="home-screen">
      <View style={{ gap: 28 }}>
        <GradientCard onPress={onRecord} accessibilityLabel="Record new dream" testID="record-cta">
          <Txt variant="title" className="text-ink">
            Record new dream →
          </Txt>
        </GradientCard>

        <View className="gap-2">
          <Txt variant="headline">Recent topics</Txt>
          {insightBody ? (
            <>
              <Txt variant="body" className="leading-6">
                {insightBody}
              </Txt>
              <ArrowLink label="learn more" onPress={onLearnMore} />
            </>
          ) : (
            <Txt variant="body" className="leading-6">
              Record your first dream to start seeing your recurring themes and a gentle weekly
              reflection here.
            </Txt>
          )}
        </View>

        {latest && (
          <View className="gap-3">
            <ArrowLink label="Explore archive" trailing variant="headline" onPress={onExploreArchive} />
            <DreamCard
              title={latest.title}
              recordedAt={latest.recordedAt}
              moodTags={latest.moodTags}
              onPress={() => onOpenDream(latest.id)}
            />
          </View>
        )}
      </View>
    </CollapsingScreen>
  );
}
