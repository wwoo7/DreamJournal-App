// Presentational chat history — past analysis sessions, most-recent first. Tap a row
// to reopen the conversation, or start a new one (right action). Collapsing header with
// an always-visible back. Data arrives as props.
import { Pressable, View } from 'react-native';

import { ArrowLink, Card, CollapsingScreen, EmptyState, Txt } from '@/components';

export interface SessionVM {
  id: string;
  title: string;
  date: string;
}

export interface ChatsViewProps {
  sessions: SessionVM[];
  onOpen: (id: string) => void;
  onNew: () => void;
  onBack: () => void;
}

export function ChatsView({ sessions, onOpen, onNew, onBack }: ChatsViewProps) {
  return (
    <CollapsingScreen
      title="Chats"
      testID="chats-screen"
      onBack={onBack}
      right={<ArrowLink label="new chat" trailing onPress={onNew} testID="chats-new" />}
    >
      {sessions.length === 0 ? (
        <View style={{ height: 360, justifyContent: 'center' }}>
          <EmptyState
            title="No chats yet"
            subtitle="Start a conversation with your dream analyst."
            testID="chats-empty"
          />
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          {sessions.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => onOpen(item.id)}
              accessibilityRole="button"
              accessibilityLabel={`Open chat: ${item.title}`}
              testID={`chat-row-${item.id}`}
            >
              <Card className="p-4">
                <Txt variant="micro">{item.date}</Txt>
                <Txt variant="body" className="text-ink" style={{ marginTop: 4 }}>
                  {item.title}
                </Txt>
              </Card>
            </Pressable>
          ))}
        </View>
      )}
    </CollapsingScreen>
  );
}
