import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router } from 'expo-router';

import { chatSessionsByRecentQuery, insertChatSession } from '@/db/repo';
import { formatDreamDate } from '@/engines';
import { newId } from '@/lib/id';
import { ChatsView, type SessionVM } from '@/screens/ChatsView';

// Chat history container — past analysis sessions, newest first.
export default function ChatsScreen() {
  const { data: rows } = useLiveQuery(chatSessionsByRecentQuery());
  const sessions: SessionVM[] = rows.map((s) => ({
    id: s.id,
    title: s.title || 'Dream analysis',
    date: formatDreamDate(s.lastMessageAt),
  }));

  const newChat = async () => {
    const id = newId('c');
    const now = Date.now();
    await insertChatSession({ id, createdAt: now, title: 'Dream analysis', lastMessageAt: now });
    router.replace(`/chat/${id}`);
  };

  return (
    <ChatsView
      sessions={sessions}
      onOpen={(id) => router.push(`/chat/${id}`)}
      onNew={newChat}
      onBack={() => router.back()}
    />
  );
}
