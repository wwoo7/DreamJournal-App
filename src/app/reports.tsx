import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router } from 'expo-router';

import { insightsByRecentQuery } from '@/db/repo';
import { ReportsView, type ReportVM } from '@/screens/ReportsView';

// Reports container — the cached Insight reports (Home "→ learn more" + Analysis hub
// "reports" land here). Titles/periods are derived from the stored rows.
const KIND_TITLE: Record<string, string> = { recent_topics: 'Recent topics' };

// Humanize any unmapped insight kind so a raw snake_case id never reaches the UI.
const humanizeKind = (kind: string) =>
  kind.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

function periodLabel(start: number, end: number): string {
  const fmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
  const days = Math.max(1, Math.round((end - start) / 86_400_000));
  return `${fmt.format(new Date(start))} – ${fmt.format(new Date(end))} · last ${days} days`;
}

export default function ReportsScreen() {
  const { data: rows } = useLiveQuery(insightsByRecentQuery());
  const reports: ReportVM[] = rows.map((r) => ({
    id: r.id,
    title: KIND_TITLE[r.kind] ?? humanizeKind(r.kind),
    period: periodLabel(r.periodStart, r.periodEnd),
    body: r.body,
    themes: r.themesJson ?? [],
    suggestion: r.suggestion,
  }));

  return <ReportsView reports={reports} onBack={() => router.back()} />;
}
