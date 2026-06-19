import { describe, expect, it } from '@jest/globals';
import { render } from '@testing-library/react-native';

import { DEMO_DREAMS, DEMO_INSIGHT } from '@/ai/mock/demoData';
import { HomeView } from '@/screens/HomeView';

// Deterministic serialization lock for the Home screen (no DB, no clock, no model)
// — the regression baseline after visual-verify against example/screens/01-home.png.
describe('HomeView', () => {
  const flight = DEMO_DREAMS[0].dream;

  it('renders the seeded mockup state', async () => {
    const view = await render(
      <HomeView
        greeting="Good Morning, Jessica"
        insightBody={DEMO_INSIGHT.body}
        latest={{
          id: flight.id,
          title: flight.title ?? '',
          recordedAt: flight.recordedAt,
          moodTags: [
            { id: 't-nightmare', label: 'nightmare', category: 'mood', colorKey: 'nightmare' },
          ],
        }}
        onRecord={() => {}}
        onLearnMore={() => {}}
        onExploreArchive={() => {}}
        onOpenDream={() => {}}
      />,
    );

    expect(view.getByTestId('screen-title')).toBeTruthy();
    expect(view.getByTestId('record-cta')).toBeTruthy();
    expect(view.getByText('Missing my flight')).toBeTruthy();
    expect(view.getByText('05/27/2026 - Wednesday')).toBeTruthy();
    expect(view.toJSON()).toMatchSnapshot();
  });
});
