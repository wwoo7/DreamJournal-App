// One chat message. The assistant's replies sit on an off-white card at the left;
// the user's sit in a soft lavender bubble at the right. RAG-cited dream chips render
// underneath an assistant reply (passed as children). Mono throughout; on paper, so
// NativeWind classes apply normally.
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Txt } from './Txt';

export interface ChatBubbleProps {
  role: 'user' | 'assistant';
  text: string;
  children?: ReactNode;
  testID?: string;
}

export function ChatBubble({ role, text, children, testID }: ChatBubbleProps) {
  const isUser = role === 'user';
  return (
    <View
      testID={testID}
      style={{ alignSelf: isUser ? 'flex-end' : 'flex-start', maxWidth: '86%', gap: 8 }}
    >
      <View
        className={isUser ? 'bg-tab-active' : 'bg-card border border-hairline'}
        style={{ borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12 }}
      >
        <Txt variant="body" className="text-ink" style={{ lineHeight: 21 }}>
          {text}
        </Txt>
      </View>
      {children}
    </View>
  );
}
