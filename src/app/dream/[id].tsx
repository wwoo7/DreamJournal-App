import { eq } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { getAI } from '@/ai';
import { resummarizeDream } from '@/capture/resummarize';
import { db } from '@/db/client';
import { deleteDream } from '@/db/repo';
import { dreamTags, dreams as dreamsTable, tags as tagsTable } from '@/db/schema';
import { usePalette } from '@/design/theme';
import { tagColor } from '@/engines';
import { DetailView } from '@/screens/DetailView';

// Dream Detail container — the dream + its tags (live), with delete CRUD.
export default function DreamDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = params.id;
  const palette = usePalette();
  const [resummarizing, setResummarizing] = useState(false);

  const { data: dreamRows } = useLiveQuery(
    db.select().from(dreamsTable).where(eq(dreamsTable.id, id)),
    [id],
  );
  const { data: tagRows } = useLiveQuery(
    db
      .select({ tag: tagsTable, weight: dreamTags.weight })
      .from(dreamTags)
      .innerJoin(tagsTable, eq(dreamTags.tagId, tagsTable.id))
      .where(eq(dreamTags.dreamId, id)),
    [id],
  );

  const dream = dreamRows[0];
  if (!dream) return null;

  const moodTags = tagRows.filter((r) => r.tag.category === 'mood').map((r) => r.tag);
  const topics = tagRows
    .filter((r) => r.tag.category === 'theme')
    .map((r) => ({ label: r.tag.label, color: tagColor(r.tag, palette), weight: r.weight }));

  const onResummarize = async () => {
    if (resummarizing) return;
    setResummarizing(true);
    try {
      await resummarizeDream(id, dream.transcript);
    } catch {
      Alert.alert(
        'Couldn’t generate a summary',
        'The analysis model couldn’t summarize this dream right now. Please try again.',
      );
    } finally {
      setResummarizing(false);
    }
  };

  const onDelete = () =>
    Alert.alert('Delete dream?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteDream(id);
          await getAI().rag.remove(id);
          router.back();
        },
      },
    ]);

  return (
    <DetailView
      title={dream.title}
      recordedAt={dream.recordedAt}
      moodTags={moodTags}
      durationSec={dream.audioDurationSec}
      transcript={dream.transcript}
      summary={dream.summary}
      topics={topics}
      onBack={() => router.back()}
      onEdit={() => router.push(`/edit-dream/${id}`)}
      onOpenTranscript={() => router.push(`/transcript/${id}`)}
      onTopicPress={(label) => router.push(`/topic/${encodeURIComponent(label)}`)}
      onResummarize={onResummarize}
      resummarizing={resummarizing}
      onDelete={onDelete}
    />
  );
}
