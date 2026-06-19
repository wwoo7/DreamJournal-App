import { eq } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useLocalSearchParams } from 'expo-router';

import { Screen, Txt } from '@/components';
import { db } from '@/db/client';
import { dreams as dreamsTable } from '@/db/schema';
import { formatDuration } from '@/engines';

// Full transcript, shown as a modal sheet from Dream Detail.
export default function TranscriptSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useLiveQuery(db.select().from(dreamsTable).where(eq(dreamsTable.id, id)), [id]);
  const dream = data[0];
  if (!dream) return null;
  return (
    <Screen scroll testID="transcript-sheet">
      <Txt variant="headline" style={{ marginTop: 12 }}>
        Transcript ({formatDuration(dream.audioDurationSec)})
      </Txt>
      <Txt variant="body" className="leading-6" style={{ marginTop: 12 }}>
        {dream.transcript}
      </Txt>
    </Screen>
  );
}
