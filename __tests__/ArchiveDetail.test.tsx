import { describe, expect, it } from '@jest/globals';
import { render } from '@testing-library/react-native';

import { DEMO_DREAMS, DEMO_TAGS } from '@/ai/mock/demoData';
import type { DotTag } from '@/components';
import tokens from '@/design/tokens';
import { tagColor } from '@/engines';
import { ArchiveView, type ArchiveDream } from '@/screens/ArchiveView';
import { DetailView } from '@/screens/DetailView';

const palette = tokens.themes.vibrant;
const tagById = (id: string): DotTag => DEMO_TAGS.find((t) => t.id === id)!;

const archiveDreams: ArchiveDream[] = DEMO_DREAMS.map((d) => ({
  id: d.dream.id,
  title: d.dream.title ?? '',
  recordedAt: d.dream.recordedAt,
  moodTags: d.moodTagIds.map(tagById),
}));

describe('ArchiveView', () => {
  it('lists dreams newest-first', async () => {
    const view = await render(<ArchiveView dreams={archiveDreams} onOpen={() => {}} />);
    expect(view.getByTestId('screen-title')).toBeTruthy();
    expect(view.getByText('Missing my flight')).toBeTruthy();
    expect(view.getByText('Fridge full of mangoes')).toBeTruthy();
    expect(view.toJSON()).toMatchSnapshot();
  });

  it('shows an empty state with no dreams', async () => {
    const view = await render(<ArchiveView dreams={[]} onOpen={() => {}} />);
    expect(view.getByTestId('archive-empty')).toBeTruthy();
  });
});

describe('DetailView', () => {
  it('renders a dream with transcript, summary and topics', async () => {
    const flight = DEMO_DREAMS[0];
    const topics = flight.themeTags.map(({ id, weight }) => {
      const t = tagById(id);
      return { label: t.label, color: tagColor(t, palette), weight };
    });
    const view = await render(
      <DetailView
        title={flight.dream.title ?? ''}
        recordedAt={flight.dream.recordedAt}
        moodTags={[tagById('t-nightmare')]}
        durationSec={flight.dream.audioDurationSec ?? 0}
        transcript={flight.dream.transcript ?? ''}
        summary={flight.dream.summary ?? ''}
        topics={topics}
        onBack={() => {}}
        onEdit={() => {}}
        onOpenTranscript={() => {}}
        onDelete={() => {}}
      />,
    );
    expect(view.getByTestId('dream-detail')).toBeTruthy();
    expect(view.getByTestId('screen-title')).toBeTruthy();
    expect(view.getByText('Transcript (08:23)')).toBeTruthy();
    expect(view.getByText('Delete dream')).toBeTruthy();
    expect(view.toJSON()).toMatchSnapshot();
  });
});
