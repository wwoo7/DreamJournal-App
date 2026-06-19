// Presentational Reports surface — the cached insight reports over dream-history
// windows (Home "→ learn more" lands here). Each card shows the period, the LLM body,
// the dominant theme chips with counts, and the gentle suggestion. Collapsing header
// with an always-visible back. Data arrives as props.
import { View } from 'react-native';

import { Card, CollapsingScreen, EmptyState, Txt } from '@/components';

export interface ReportVM {
  id: string;
  title: string;
  period: string;
  body: string;
  themes: { label: string; count: number }[];
  suggestion: string;
}

export interface ReportsViewProps {
  reports: ReportVM[];
  onBack: () => void;
}

export function ReportsView({ reports, onBack }: ReportsViewProps) {
  return (
    <CollapsingScreen title="Reports" testID="reports-screen" onBack={onBack}>
      {reports.length === 0 ? (
        <View style={{ height: 360, justifyContent: 'center' }}>
          <EmptyState
            title="No reports yet"
            subtitle="Record a few dreams and your reflections will appear here."
            testID="reports-empty"
          />
        </View>
      ) : (
        <View style={{ gap: 14 }}>
          {reports.map((r) => (
            <Card key={r.id} className="p-5" testID={`report-${r.id}`}>
              <Txt variant="headline">{r.title}</Txt>
              <Txt variant="micro" style={{ marginTop: 2 }}>
                {r.period}
              </Txt>
              <Txt variant="body" className="leading-6" style={{ marginTop: 12 }}>
                {r.body}
              </Txt>

              {r.themes.length > 0 ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
                  {r.themes.map((t) => (
                    <View
                      key={t.label}
                      className="rounded-pill border border-hairline bg-paper px-3 py-1"
                    >
                      <Txt variant="micro" className="text-ink-soft">
                        {t.label} · {t.count}
                      </Txt>
                    </View>
                  ))}
                </View>
              ) : null}

              {r.suggestion ? (
                <Txt variant="callout" className="text-ink" style={{ marginTop: 14 }}>
                  ✦ {r.suggestion}
                </Txt>
              ) : null}
            </Card>
          ))}
        </View>
      )}
    </CollapsingScreen>
  );
}
