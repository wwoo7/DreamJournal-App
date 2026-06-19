import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router } from 'expo-router';
import { useState } from 'react';

import type { ChatTurn } from '@/ai/types';
import { useChat } from '@/chat/useChat';
import { insertChatMessage, insertChatSession, recentMemoriesQuery } from '@/db/repo';
import { usePalette } from '@/design/theme';
import { chatGreeting } from '@/engines';
import { newId } from '@/lib/id';
import { ChatView } from '@/screens/ChatView';
import { useProfileStore } from '@/store/useProfileStore';

// Analysis tab — opens straight into the chat. Before any messages it shows the
// memory-seeded greeting headings (no fake waveform / listening control). The session
// is created lazily on the first message, persisting the greeting as its opener so the
// conversation continues from it.
export default function AnalysisScreen() {
  const palette = usePalette();
  const name = useProfileStore((s) => s.name);
  const { data: memRows } = useLiveQuery(recentMemoriesQuery());
  const topMemory = memRows[0];

  const greetingTitle = chatGreeting({
    name,
    memory: topMemory ? { label: topMemory.label, summary: topMemory.summary } : null,
  });
  const seedTurns: ChatTurn[] = [{ role: 'assistant', content: greetingTitle }];

  const [sessionId, setSessionId] = useState<string | null>(null);

  const ensureSession = async () => {
    if (sessionId) return sessionId;
    const id = newId('c');
    const now = Date.now();
    await insertChatSession({ id, createdAt: now, title: 'Dream analysis', lastMessageAt: now });
    await insertChatMessage({
      id: newId('cm'),
      sessionId: id,
      role: 'assistant',
      content: greetingTitle,
      createdAt: now,
      citedDreamIds: topMemory?.lastSeenDreamId ? [topMemory.lastSeenDreamId] : [],
    });
    setSessionId(id);
    return id;
  };

  const chat = useChat(sessionId, ensureSession, seedTurns);

  return (
    <ChatView
      messages={chat.messages}
      streamingText={chat.streaming}
      input={chat.input}
      recording={chat.recording}
      transcribing={chat.transcribing}
      amplitudes={chat.amplitudes}
      palette={palette}
      greeting={{ title: greetingTitle, subtitle: 'Chat with your private\nDream Journal AI.' }}
      onChangeInput={chat.setInput}
      onSend={chat.send}
      onMic={chat.mic}
      onOpenDream={chat.openDream}
      onOpenReports={() => router.push('/reports')}
      onOpenHistory={() => router.push('/chats')}
      onNewChat={() => setSessionId(null)}
    />
  );
}
