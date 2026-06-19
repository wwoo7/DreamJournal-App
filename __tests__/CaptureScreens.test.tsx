import { describe, expect, it } from '@jest/globals';
import { render } from '@testing-library/react-native';

import tokens from '@/design/tokens';
import { ProcessingView } from '@/screens/ProcessingView';
import { RecordView } from '@/screens/RecordView';

const palette = tokens.themes.vibrant;

describe('RecordView', () => {
  it('renders the recording state', async () => {
    const view = await render(
      <RecordView
        elapsedSec={157}
        amplitudes={[0.2, 0.5, 0.8, 0.6, 0.9, 0.4, 0.7, 0.3, 0.6, 0.5]}
        palette={palette}
        onStop={() => {}}
      />,
    );
    expect(view.getByTestId('record-screen')).toBeTruthy();
    expect(view.getByText('Recording your dream...')).toBeTruthy();
    expect(view.getByText('02:37')).toBeTruthy(); // formatDuration(157)
    expect(view.toJSON()).toMatchSnapshot();
  });
});

describe('ProcessingView', () => {
  it('renders a pipeline phase with progress', async () => {
    const view = await render(<ProcessingView phase="summarizing" palette={palette} />);
    expect(view.getByTestId('processing-phase')).toBeTruthy();
    expect(view.getByText('Writing a summary…')).toBeTruthy();
    expect(view.toJSON()).toMatchSnapshot();
  });
});
