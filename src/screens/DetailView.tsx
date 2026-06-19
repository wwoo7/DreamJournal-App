// Presentational Dream Detail — title (collapsing large title) with an always-visible
// back + edit in the sticky bar, then date + mood, clipped transcript (tap → full
// sheet), summary, and the physics topic blobs. Delete is the wired CRUD at the foot.
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import {
  type BlobTopic,
  CollapsingScreen,
  type DotTag,
  MoodDot,
  TopicBlobField,
  TranscriptPreview,
  Txt,
} from '@/components';
import { formatDreamDate, formatDuration } from '@/engines';

export interface DetailViewProps {
  title: string;
  recordedAt: number;
  moodTags: DotTag[];
  durationSec: number;
  transcript: string;
  summary: string;
  topics: BlobTopic[];
  onBack: () => void;
  onEdit: () => void;
  onOpenTranscript: () => void;
  onTopicPress?: (label: string) => void;
  /** Re-run analysis for a dream saved without a summary (LLM refused/offline at capture). */
  onResummarize?: () => void;
  resummarizing?: boolean;
  onDelete: () => void;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ marginTop: 30 }}>
      <Txt variant="headline" style={{ marginBottom: 12 }}>
        {title}
      </Txt>
      {children}
    </View>
  );
}

export function DetailView({
  title,
  recordedAt,
  moodTags,
  durationSec,
  transcript,
  summary,
  topics,
  onBack,
  onEdit,
  onOpenTranscript,
  onTopicPress,
  onResummarize,
  resummarizing,
  onDelete,
}: DetailViewProps) {
  return (
    <CollapsingScreen
      title={title}
      testID="dream-detail"
      onBack={onBack}
      right={
        <Pressable
          onPress={onEdit}
          accessibilityRole="button"
          accessibilityLabel="Edit dream"
          testID="detail-edit"
          hitSlop={12}
        >
          <Txt variant="callout" className="text-ink">
            edit
          </Txt>
        </Pressable>
      }
    >
      <View style={{ marginTop: 2, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <Txt variant="micro">{formatDreamDate(recordedAt)}</Txt>
        {moodTags.map((mood) => (
          <View key={mood.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Txt variant="micro">•</Txt>
            <MoodDot tag={mood} />
            <Txt variant="micro" className="lowercase">
              {mood.label}
            </Txt>
          </View>
        ))}
      </View>

      <Section title={`Transcript (${formatDuration(durationSec)})`}>
        <TranscriptPreview text={transcript} onPress={onOpenTranscript} />
      </Section>

      <Section title="Summary">
        {summary ? (
          <Txt variant="body" className="leading-6">
            {summary}
          </Txt>
        ) : (
          <View style={{ gap: 12 }}>
            <Txt variant="body" className="text-ink-soft leading-6">
              No summary yet — analysis was skipped or unavailable for this dream.
            </Txt>
            {onResummarize ? (
              <Pressable
                onPress={onResummarize}
                disabled={resummarizing}
                accessibilityRole="button"
                accessibilityLabel="Generate summary"
                testID="resummarize"
                style={{ alignSelf: 'flex-start', opacity: resummarizing ? 0.5 : 1 }}
              >
                <Txt variant="callout" className="text-ink">
                  {resummarizing ? 'Summarizing…' : '✦ Generate summary'}
                </Txt>
              </Pressable>
            ) : null}
          </View>
        )}
      </Section>

      {topics.length > 0 ? (
        <Section title="Topics">
          <TopicBlobField topics={topics} onTopicPress={onTopicPress} />
        </Section>
      ) : null}

      <Pressable
        onPress={onDelete}
        accessibilityRole="button"
        testID="detail-delete"
        style={{ marginTop: 36, marginBottom: 8, alignItems: 'center' }}
      >
        <Txt variant="callout" className="text-danger">
          Delete dream
        </Txt>
      </Pressable>
    </CollapsingScreen>
  );
}
