import { desc, eq } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router } from 'expo-router';

import { type DotTag } from '@/components';
import { db } from '@/db/client';
import { dreamTags, dreams as dreamsTable, insights, tags as tagsTable } from '@/db/schema';
import { greeting } from '@/engines';
import { HomeView } from '@/screens/HomeView';
import { useProfileStore } from '@/store/useProfileStore';

// Home ("new" tab) container. Every value is computed from live DB data + the
// profile — greeting from the clock + name, the report from the cached Insight,
// the peek from the most recent dream. Nothing here is hardcoded copy.
export default function Home() {
  const name = useProfileStore((s) => s.name);
  const firstName = name.trim().split(/\s+/)[0] || undefined;

  const { data: dreamRows } = useLiveQuery(
    db.select().from(dreamsTable).orderBy(desc(dreamsTable.recordedAt)),
  );
  const { data: insightRows } = useLiveQuery(
    db
      .select()
      .from(insights)
      .where(eq(insights.kind, 'recent_topics'))
      .orderBy(desc(insights.generatedAt))
      .limit(1),
  );
  const { data: moodRows } = useLiveQuery(
    db
      .select({ dreamId: dreamTags.dreamId, tag: tagsTable })
      .from(dreamTags)
      .innerJoin(tagsTable, eq(dreamTags.tagId, tagsTable.id))
      .where(eq(tagsTable.category, 'mood')),
  );

  const latest = dreamRows[0];
  const insight = insightRows[0];
  const moodTags: DotTag[] = latest
    ? moodRows.filter((r) => r.dreamId === latest.id).map((r) => r.tag)
    : [];

  return (
    <HomeView
      greeting={greeting(new Date(), firstName)}
      insightBody={insight?.body}
      latest={
        latest
          ? { id: latest.id, title: latest.title, recordedAt: latest.recordedAt, moodTags }
          : undefined
      }
      onRecord={() => router.push('/record')}
      onLearnMore={() => router.push('/reports')}
      onExploreArchive={() => router.push('/archive')}
      onOpenDream={(id) => router.push(`/dream/${id}`)}
    />
  );
}
