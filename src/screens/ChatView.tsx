// Presentational chat conversation — a readable thread on paper. Assistant replies
// stream in and carry RAG-cited dream chips; the user's turns sit in lavender bubbles.
// Before any messages exist it shows the memory-seeded greeting headings (the Analysis
// tab's empty state). A text input + mic (voice-first, text fallback) sit at the foot.
// Data + handlers arrive as props; the container owns streaming + persistence.
import { SymbolView } from 'expo-symbols';
import { useEffect, useRef } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ChatBubble, CitedDreamChip, GlassButton, Txt, Waveform } from '@/components';
import type { Palette } from '@/design/tokens';

export interface ChatCitedDream {
  id: string;
  title: string;
}
export interface ChatMessageVM {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  cited: ChatCitedDream[];
}

export interface ChatViewProps {
  messages: ChatMessageVM[];
  streamingText: string | null;
  input: string;
  /** Mic is actively recording (drives the inline waveform). */
  recording: boolean;
  /** Recorded audio is being transcribed into the message field. */
  transcribing: boolean;
  amplitudes: number[];
  palette: Palette;
  greeting?: { title: string; subtitle: string };
  onChangeInput: (t: string) => void;
  onSend: () => void;
  /** Toggle voice recording (start / stop+transcribe). */
  onMic?: () => void;
  onOpenDream: (id: string) => void;
  onBack?: () => void;
  onOpenReports?: () => void;
  onOpenHistory?: () => void;
  onNewChat?: () => void;
}

export function ChatView({
  messages,
  streamingText,
  input,
  recording,
  transcribing,
  amplitudes,
  palette,
  greeting,
  onChangeInput,
  onSend,
  onMic,
  onOpenDream,
  onBack,
  onOpenReports,
  onOpenHistory,
  onNewChat,
}: ChatViewProps) {
  const listRef = useRef<FlatList<ChatMessageVM>>(null);
  const { width } = useWindowDimensions();
  const waveW = Math.min(width - 130, 240); // fits the input area beside the buttons
  const data =
    streamingText != null
      ? [...messages, { id: '__streaming', role: 'assistant' as const, text: streamingText, cited: [] }]
      : messages;
  const showGreeting = data.length === 0 && greeting != null;

  useEffect(() => {
    const t = setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(t);
  }, [data.length, streamingText]);

  const canSend = input.trim().length > 0 && streamingText == null;

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-paper" testID="chat-screen">
      {onBack ? (
        <View className="flex-row items-center gap-3 px-6 pt-1 pb-2">
          <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Back" testID="chat-back" hitSlop={12}>
            <Txt variant="title" className="text-ink">
              ←
            </Txt>
          </Pressable>
          <Txt variant="headline">Dream analysis</Txt>
        </View>
      ) : (
        <View className="flex-row items-center justify-between px-6 pt-1 pb-2">
          <Pressable onPress={onOpenReports} accessibilityRole="link" accessibilityLabel="Open reports" testID="chat-reports" hitSlop={10}>
            <Txt variant="callout" className="text-ink-soft lowercase">
              reports
            </Txt>
          </Pressable>
          <View className="flex-row items-center" style={{ gap: 20 }}>
            {onNewChat ? (
              <Pressable onPress={onNewChat} accessibilityRole="button" accessibilityLabel="New chat" testID="chat-new" hitSlop={10}>
                <Txt variant="callout" className="text-ink-soft lowercase">
                  new chat
                </Txt>
              </Pressable>
            ) : null}
            <Pressable onPress={onOpenHistory} accessibilityRole="link" accessibilityLabel="Open chat history" testID="chat-history" hitSlop={10}>
              <Txt variant="callout" className="text-ink-soft lowercase">
                history
              </Txt>
            </Pressable>
          </View>
        </View>
      )}

      {showGreeting ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 34 }} testID="chat-greeting">
          <Txt
            className="font-mono-bold text-ink"
            style={{ fontSize: 21, lineHeight: 30, textAlign: 'center' }}
          >
            {greeting.title}
          </Txt>
          <Txt
            className="font-mono text-ink-soft"
            style={{ fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 14, opacity: 0.8 }}
          >
            {greeting.subtitle}
          </Txt>
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={data}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 16, gap: 14 }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <ChatBubble role={item.role} text={item.text} testID={`msg-${item.id}`}>
              {item.cited.length > 0 ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {item.cited.map((c) => (
                    <CitedDreamChip
                      key={c.id}
                      title={c.title}
                      onPress={() => onOpenDream(c.id)}
                      testID={`cite-${c.id}`}
                    />
                  ))}
                </View>
              ) : null}
            </ChatBubble>
          )}
        />
      )}

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View
          className="flex-row items-end"
          style={{ gap: 8, paddingHorizontal: 16, paddingTop: 4, paddingBottom: 6 }}
        >
          <View
            className="flex-1 rounded-card border border-hairline bg-card"
            style={{ paddingHorizontal: 16, minHeight: 46, justifyContent: 'center' }}
          >
            {recording ? (
              <View style={{ height: 30, justifyContent: 'center' }} testID="chat-recording">
                <Waveform amplitudes={amplitudes} color={palette.wave.chat} width={waveW} height={30} />
              </View>
            ) : transcribing ? (
              <Txt variant="callout" className="text-ink-soft" style={{ paddingVertical: 12 }} testID="chat-transcribing">
                Transcribing…
              </Txt>
            ) : (
              <TextInput
                value={input}
                onChangeText={onChangeInput}
                placeholder="Ask about your dreams…"
                placeholderTextColor={palette.muted}
                multiline
                style={{
                  fontFamily: 'SpaceMono',
                  fontSize: 14,
                  lineHeight: 20,
                  color: palette.ink,
                  paddingVertical: 12,
                  maxHeight: 96,
                }}
                testID="chat-input"
              />
            )}
          </View>

          {recording ? (
            <GlassButton
              onPress={onMic}
              accessibilityLabel="Stop recording"
              testID="chat-stop"
              radius={23}
              style={{ width: 46, height: 46 }}
            >
              <View style={{ width: 16, height: 16, borderRadius: 4, backgroundColor: palette.ink }} />
            </GlassButton>
          ) : (
            <>
              {onMic && !transcribing ? (
                <GlassButton
                  onPress={onMic}
                  accessibilityLabel="Voice input"
                  testID="chat-mic"
                  radius={23}
                  style={{ width: 46, height: 46 }}
                >
                  <SymbolView name="mic.fill" size={20} tintColor={palette.ink} />
                </GlassButton>
              ) : null}
              <GlassButton
                onPress={onSend}
                disabled={!canSend || transcribing}
                accessibilityLabel="Send"
                testID="chat-send"
                radius={23}
                style={{ width: 46, height: 46 }}
              >
                <SymbolView name="arrow.up" size={20} tintColor={palette.ink} />
              </GlassButton>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
