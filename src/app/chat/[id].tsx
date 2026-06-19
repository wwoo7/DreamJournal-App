import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router, useLocalSearchParams } from 'expo-router';

import type { ChatTurn } from '@/ai/types';
import { useChat } from '@/chat/useChat';
import { recentMemoriesQuery } from '@/db/repo';
import { usePalette } from '@/design/theme';
import { chatGreeting } from '@/engines';
import { ChatView } from '@/screens/ChatView';
import { useProfileStore } from '@/store/useProfileStore';

// A saved chat session opened from history — the conversation with a back button. The
// streaming/RAG/persistence logic is shared via useChat. A freshly-created (empty)
// session shows the same memory-seeded greeting empty state as the Analysis tab, and
// carries that greeting into history on the first reply (seedTurns), so a new chat is
// never a blank thread.
export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const palette = usePalette();
  const name = useProfileStore((s) => s.name);
  const { data: memRows } = useLiveQuery(recentMemoriesQuery());
  const topMemory = memRows[0];

  const greetingTitle = chatGreeting({
    name,
    memory: topMemory ? { label: topMemory.label, summary: topMemory.summary } : null,
  });
  const seedTurns: ChatTurn[] = [{ role: 'assistant', content: greetingTitle }];

  const chat = useChat(id, async () => id, seedTurns);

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
      onBack={() => router.back()}
    />
  );
}
