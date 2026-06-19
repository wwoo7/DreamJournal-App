// Presentational dream editor — title + transcript text (standard CRUD; no special
// pre-save gate). Cancel/Save in the header. On save the container persists and
// re-embeds for retrieval. Data + handlers arrive as props.
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Txt } from '@/components';
import type { Palette } from '@/design/tokens';

export interface EditDreamViewProps {
  title: string;
  transcript: string;
  palette: Palette;
  onChangeTitle: (t: string) => void;
  onChangeTranscript: (t: string) => void;
  onSave: () => void;
  onCancel: () => void;
  saveEnabled?: boolean;
}

export function EditDreamView({
  title,
  transcript,
  palette,
  onChangeTitle,
  onChangeTranscript,
  onSave,
  onCancel,
  saveEnabled = true,
}: EditDreamViewProps) {
  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-paper" testID="edit-dream">
      <View
        className="flex-row items-center justify-between"
        style={{ paddingHorizontal: 24, paddingTop: 18, paddingBottom: 10 }}
      >
        <Pressable onPress={onCancel} accessibilityRole="button" accessibilityLabel="Cancel" testID="edit-cancel" hitSlop={12}>
          <Txt variant="callout" className="text-ink-soft">
            Cancel
          </Txt>
        </Pressable>
        <Txt variant="headline">Edit dream</Txt>
        <Pressable
          onPress={saveEnabled ? onSave : undefined}
          accessibilityRole="button"
          accessibilityLabel="Save"
          testID="edit-save"
          hitSlop={12}
          style={{ opacity: saveEnabled ? 1 : 0.35 }}
        >
          <Txt variant="callout" className="font-mono-bold text-ink">
            Save
          </Txt>
        </Pressable>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 12, paddingBottom: 32, gap: 18 }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ gap: 8 }}>
            <Txt variant="label">Title</Txt>
            <TextInput
              value={title}
              onChangeText={onChangeTitle}
              placeholder="Dream title"
              placeholderTextColor={palette.muted}
              testID="edit-title"
              style={{
                fontFamily: 'SpaceMono-Bold',
                fontSize: 17,
                color: palette.ink,
                backgroundColor: palette.card,
                borderWidth: 1,
                borderColor: palette.hairline,
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 12,
              }}
            />
          </View>

          <View style={{ gap: 8 }}>
            <Txt variant="label">Transcript</Txt>
            <TextInput
              value={transcript}
              onChangeText={onChangeTranscript}
              placeholder="What happened in your dream…"
              placeholderTextColor={palette.muted}
              multiline
              textAlignVertical="top"
              testID="edit-transcript"
              style={{
                fontFamily: 'SpaceMono',
                fontSize: 14,
                lineHeight: 22,
                color: palette.ink,
                backgroundColor: palette.card,
                borderWidth: 1,
                borderColor: palette.hairline,
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 12,
                minHeight: 240,
              }}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
