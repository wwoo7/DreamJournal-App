import { eq } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { getAI } from '@/ai';
import { db } from '@/db/client';
import { updateDream } from '@/db/repo';
import { dreams as dreamsTable } from '@/db/schema';
import { usePalette } from '@/design/theme';
import { EditDreamView } from '@/screens/EditDreamView';

// Dream editor container — standard CRUD on title + transcript. Loads the dream, then
// hands it to the form which seeds its fields once (state initialized from props, no
// effect). On save it persists and re-embeds so RAG retrieval reflects the new text.
export default function EditDreamScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useLiveQuery(db.select().from(dreamsTable).where(eq(dreamsTable.id, id)), [id]);
  const dream = data[0];
  if (!dream) return null;
  return <EditForm id={id} initialTitle={dream.title} initialTranscript={dream.transcript} />;
}

function EditForm({
  id,
  initialTitle,
  initialTranscript,
}: {
  id: string;
  initialTitle: string;
  initialTranscript: string;
}) {
  const palette = usePalette();
  const [title, setTitle] = useState(initialTitle);
  const [transcript, setTranscript] = useState(initialTranscript);

  const save = async () => {
    await updateDream(id, { title: title.trim(), transcript: transcript.trim() });
    // The edit is persisted — leave the editor immediately. Re-index in the background so
    // RAG reflects the new text; the real embedder can be slow/unavailable on device and
    // must never strand the user on this screen (mock no-op on the simulator).
    router.back();
    getAI()
      .rag.index(id, transcript.trim())
      .catch(() => {});
  };

  return (
    <EditDreamView
      title={title}
      transcript={transcript}
      palette={palette}
      onChangeTitle={setTitle}
      onChangeTranscript={setTranscript}
      onSave={save}
      onCancel={() => router.back()}
      saveEnabled={title.trim().length > 0}
    />
  );
}
