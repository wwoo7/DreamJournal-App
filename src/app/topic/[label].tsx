import { eq } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DreamCard, EmptyState, Txt, type DotTag } from '@/components';
import { db } from '@/db/client';
import { dreamsByTagLabelQuery } from '@/db/repo';
import { dreamTags, tags as tagsTable } from '@/db/schema';

// Topic sheet (modal) — the dreams that share a topic, opened by tapping a blob on Dream
// Detail. Live-queried so it stays in sync with edits/deletes.
export default function TopicScreen() {
  const params = useLocalSearchParams<{ label: string }>();
  const label = params.label ?? '';

  const { data: rows } = useLiveQuery(dreamsByTagLabelQuery(label), [label]);
  const { data: moodRows } = useLiveQuery(
    db
      .select({ dreamId: dreamTags.dreamId, tag: tagsTable })
      .from(dreamTags)
      .innerJoin(tagsTable, eq(dreamTags.tagId, tagsTable.id))
      .where(eq(tagsTable.category, 'mood')),
  );

  const moodsByDream: Record<string, DotTag[]> = {};
  for (const r of moodRows) (moodsByDream[r.dreamId] ??= []).push(r.tag);
  const dreams = rows.map((r) => r.dream);

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-paper" testID="topic-screen">
      <View className="flex-row items-center justify-between px-6 pt-2 pb-3">
        <Txt variant="headline">{label}</Txt>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Close" testID="topic-close" hitSlop={12}>
          <Txt variant="callout" className="text-ink-soft lowercase">
            done
          </Txt>
        </Pressable>
      </View>

      {dreams.length === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <EmptyState title="No dreams" subtitle={`No dreams tagged “${label}” yet.`} testID="topic-empty" />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24, gap: 12 }}
          showsVerticalScrollIndicator={false}
        >
          {dreams.map((d) => (
            <DreamCard
              key={d.id}
              title={d.title}
              recordedAt={d.recordedAt}
              moodTags={moodsByDream[d.id] ?? []}
              tagsBelow
              onPress={() => router.push(`/dream/${d.id}`)}
              testID={`topic-dream-${d.id}`}
            />
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
