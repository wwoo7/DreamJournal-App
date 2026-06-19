import { describe, expect, it } from '@jest/globals';
import { render } from '@testing-library/react-native';

import tokens from '@/design/tokens';
import { EditDreamView } from '@/screens/EditDreamView';

const palette = tokens.themes.vibrant;

describe('EditDreamView', () => {
  it('seeds the title + transcript fields from the dream', async () => {
    const view = await render(
      <EditDreamView
        title="Missing my flight"
        transcript="I was at the airport and I already know I'm late."
        palette={palette}
        onChangeTitle={() => {}}
        onChangeTranscript={() => {}}
        onSave={() => {}}
        onCancel={() => {}}
      />,
    );
    expect(view.getByTestId('edit-dream')).toBeTruthy();
    expect(view.getByTestId('edit-title').props.value).toBe('Missing my flight');
    expect(view.getByTestId('edit-transcript').props.value).toBe(
      "I was at the airport and I already know I'm late.",
    );
    expect(view.getByTestId('edit-save')).toBeTruthy();
    expect(view.toJSON()).toMatchSnapshot();
  });
});
