import { desc, eq } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router } from 'expo-router';

import { type DotTag } from '@/components';
import { db } from '@/db/client';
import { dreamTags, dreams as dreamsTable, tags as tagsTable } from '@/db/schema';
import { ArchiveView, type ArchiveDream } from '@/screens/ArchiveView';

// Archive container — all dreams (most recent first) with their mood tags, live.
export default function ArchiveScreen() {
  const { data: dreamRows } = useLiveQuery(
    db.select().from(dreamsTable).orderBy(desc(dreamsTable.recordedAt)),
  );
  const { data: moodRows } = useLiveQuery(
    db
      .select({ dreamId: dreamTags.dreamId, tag: tagsTable })
      .from(dreamTags)
      .innerJoin(tagsTable, eq(dreamTags.tagId, tagsTable.id))
      .where(eq(tagsTable.category, 'mood')),
  );

  const byDream: Record<string, DotTag[]> = {};
  for (const r of moodRows) (byDream[r.dreamId] ??= []).push(r.tag);

  const dreams: ArchiveDream[] = dreamRows.map((d) => ({
    id: d.id,
    title: d.title,
    recordedAt: d.recordedAt,
    moodTags: byDream[d.id] ?? [],
  }));

  return <ArchiveView dreams={dreams} onOpen={(id) => router.push(`/dream/${id}`)} />;
}
