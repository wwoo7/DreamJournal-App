// Presentational "Manage on-device AI" screen — lists every model the active backend uses
// (speech-to-text, analysis LLM, embeddings) with size + on-disk status and per-model
// actions. Pure: data + handlers arrive as props so it renders deterministically.
import { Pressable, View } from 'react-native';

import { CollapsingScreen, ProgressBar, Txt } from '@/components';
import type { Palette } from '@/design/tokens';

export type ModelStatus = 'active' | 'downloaded' | 'available' | 'builtin';

export interface ManagedModelRow {
  id: string;
  title: string;
  /** "163 MB · Speech-to-text" etc. */
  meta: string;
  status: ModelStatus;
  /** 0–100 while downloading; null when idle. `deleting` shows a removing state. */
  pct?: number | null;
  deleting?: boolean;
  hasCard: boolean;
  /** Needs more RAM than this device has — can't be downloaded/activated (would OOM). */
  tooLarge?: boolean;
}

export interface ModelGroup {
  role: string;
  note?: string;
  models: ManagedModelRow[];
}

export type SttEngine = 'whisper' | 'apple';

export interface ModelsViewProps {
  backendLabel: string;
  storageUsed: string;
  groups: ModelGroup[];
  busy: boolean;
  palette: Palette;
  /** Speech-to-text engine selector (only meaningful on real/Apple backends). */
  sttEngine?: SttEngine;
  appleSttAvailable?: boolean;
  onSelectSttEngine?: (engine: SttEngine) => void;
  onDownload: (id: string) => void;
  onActivate: (id: string) => void;
  onDelete: (id: string) => void;
  onOpenCard: (id: string) => void;
}

const STATUS_TEXT: Record<ModelStatus, string> = {
  active: 'Active',
  downloaded: 'On device',
  available: 'Not downloaded',
  builtin: 'Built-in',
};

function ActionButton({
  label,
  tone = 'default',
  disabled,
  palette,
  onPress,
  testID,
}: {
  label: string;
  tone?: 'default' | 'danger';
  disabled?: boolean;
  palette: Palette;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
      style={{
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: tone === 'danger' ? palette.moods.nightmare : palette.hairline,
        opacity: disabled ? 0.4 : 1,
      }}
    >
      <Txt variant="micro" style={{ color: tone === 'danger' ? palette.moods.nightmare : palette.ink }}>
        {label}
      </Txt>
    </Pressable>
  );
}

function EngineSelector({
  value,
  appleAvailable,
  palette,
  onSelect,
}: {
  value: SttEngine;
  appleAvailable: boolean;
  palette: Palette;
  onSelect: (e: SttEngine) => void;
}) {
  const options: { id: SttEngine; label: string; disabled?: boolean }[] = [
    { id: 'whisper', label: 'Whisper' },
    { id: 'apple', label: 'Apple Dictation', disabled: !appleAvailable },
  ];
  return (
    <View style={{ gap: 6, paddingVertical: 10 }}>
      <Txt variant="micro" style={{ color: palette.muted }}>
        Transcription engine
      </Txt>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {options.map((o) => {
          const active = o.id === value;
          return (
            <Pressable
              key={o.id}
              onPress={() => onSelect(o.id)}
              disabled={o.disabled}
              accessibilityRole="button"
              accessibilityState={{ selected: active, disabled: o.disabled }}
              accessibilityLabel={o.label}
              testID={`stt-engine-${o.id}`}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 12,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: active ? palette.ink : palette.hairline,
                backgroundColor: active ? palette.tabActive : palette.card,
                opacity: o.disabled ? 0.4 : 1,
              }}
            >
              <Txt variant="micro" className="text-ink">
                {o.label}
              </Txt>
            </Pressable>
          );
        })}
      </View>
      <Txt variant="micro" style={{ color: palette.muted }}>
        {!appleAvailable
          ? 'Apple Dictation needs iOS 26 SpeechAnalyzer — not available on this device. Using Whisper.'
          : value === 'apple'
            ? 'Apple Speech — built-in, on the Neural Engine, no download.'
            : 'Whisper — downloaded, runs on CPU on this device.'}
      </Txt>
    </View>
  );
}

function ModelRow({
  m,
  busy,
  palette,
  onDownload,
  onActivate,
  onDelete,
  onOpenCard,
}: {
  m: ManagedModelRow;
  busy: boolean;
  palette: Palette;
  onDownload: (id: string) => void;
  onActivate: (id: string) => void;
  onDelete: (id: string) => void;
  onOpenCard: (id: string) => void;
}) {
  const downloading = m.pct != null;
  const on = m.status === 'active' || m.status === 'downloaded';
  return (
    <View
      testID={`model-${m.id}`}
      style={{
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: palette.hairline,
        gap: 8,
      }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <Txt variant="callout" className="text-ink" style={{ flexShrink: 1 }}>
          {m.title}
        </Txt>
        <Txt
          variant="micro"
          style={{ color: m.status === 'active' ? palette.moods.wealth : palette.muted }}
        >
          {m.deleting ? 'Removing…' : STATUS_TEXT[m.status]}
        </Txt>
      </View>
      <Txt variant="micro" style={{ color: palette.muted }}>
        {m.meta}
      </Txt>

      {downloading ? (
        <View style={{ gap: 6, marginTop: 2 }}>
          <ProgressBar pct={m.pct ?? 0} color={palette.ink} trackColor={palette.hairline} />
          <Txt variant="micro" style={{ color: palette.muted }}>{`${Math.round(m.pct ?? 0)}%`}</Txt>
        </View>
      ) : m.status === 'builtin' ? null : (
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          {!on ? (
            <ActionButton label="Download" disabled={busy} palette={palette} onPress={() => onDownload(m.id)} testID={`dl-${m.id}`} />
          ) : (
            <>
              {m.status !== 'active' ? (
                <ActionButton label="Activate" disabled={busy} palette={palette} onPress={() => onActivate(m.id)} testID={`activate-${m.id}`} />
              ) : null}
              <ActionButton label="Delete" tone="danger" disabled={busy} palette={palette} onPress={() => onDelete(m.id)} testID={`del-${m.id}`} />
            </>
          )}
          {m.tooLarge && m.status !== 'active' ? (
            <Txt variant="micro" style={{ color: palette.muted }} testID={`toobig-${m.id}`}>
              ⚠ large for this device
            </Txt>
          ) : null}
          {m.hasCard ? (
            <ActionButton label="Model card ↗" disabled={busy} palette={palette} onPress={() => onOpenCard(m.id)} testID={`card-${m.id}`} />
          ) : null}
        </View>
      )}
    </View>
  );
}

export function ModelsView({
  backendLabel,
  storageUsed,
  groups,
  busy,
  palette,
  sttEngine,
  appleSttAvailable,
  onSelectSttEngine,
  onDownload,
  onActivate,
  onDelete,
  onOpenCard,
}: ModelsViewProps) {
  return (
    <CollapsingScreen title="AI Models" testID="models-screen">
      <View style={{ marginTop: 4, marginBottom: 8, gap: 2 }}>
        <Txt variant="micro" style={{ color: palette.muted }}>{`Backend: ${backendLabel}`}</Txt>
        <Txt variant="micro" style={{ color: palette.muted }}>{`Storage used: ${storageUsed}`}</Txt>
      </View>

      {groups.map((g) => (
        <View key={g.role} style={{ marginTop: 18 }}>
          <Txt variant="headline" style={{ marginBottom: 2 }}>
            {g.role}
          </Txt>
          {g.note ? (
            <Txt variant="micro" style={{ color: palette.muted, marginBottom: 4 }}>
              {g.note}
            </Txt>
          ) : null}
          {g.role === 'Speech-to-text' && sttEngine && onSelectSttEngine ? (
            <EngineSelector
              value={sttEngine}
              appleAvailable={appleSttAvailable ?? false}
              palette={palette}
              onSelect={onSelectSttEngine}
            />
          ) : null}
          {g.models.map((m) => (
            <ModelRow
              key={m.id}
              m={m}
              busy={busy}
              palette={palette}
              onDownload={onDownload}
              onActivate={onActivate}
              onDelete={onDelete}
              onOpenCard={onOpenCard}
            />
          ))}
        </View>
      ))}
    </CollapsingScreen>
  );
}
