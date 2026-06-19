import { describe, expect, it } from '@jest/globals';
import { render } from '@testing-library/react-native';

import tokens from '@/design/tokens';
import { SettingsView } from '@/screens/SettingsView';

const palette = tokens.themes.vibrant;
const noop = () => {};

describe('SettingsView', () => {
  it('renders general, profile and data sections', async () => {
    const view = await render(
      <SettingsView
        appLanguage="English"
        themeName="Vibrant"
        swatchColors={[palette.moods.happy, palette.topics.money, palette.moods.nightmare]}
        profile={{ name: 'Jessica Schaefer', age: 33, sex: 'female', spokenLanguage: 'en' }}
        aiModel={{ tier: 'Auto', resolved: 'Deep Analysis' }}
        storageUsed="1.37 GB"
        onEditModel={noop}
        onManageModels={noop}
        onCycleTheme={noop}
        onEditName={noop}
        onEditAge={noop}
        onEditSex={noop}
        onEditLanguage={noop}
        onExport={noop}
        onDelete={noop}
        demoMode={false}
        onToggleDemo={noop}
      />,
    );
    expect(view.getByTestId('screen-title')).toBeTruthy();
    expect(view.getByTestId('demo-mode-row')).toBeTruthy();
    expect(view.getByText('Jessica Schaefer')).toBeTruthy();
    expect(view.getByText('Vibrant')).toBeTruthy();
    expect(view.getByText('Female')).toBeTruthy();
    expect(view.getAllByText('English')).toHaveLength(2); // App Language + Spoken Language
    expect(view.getByText('Auto · Deep Analysis')).toBeTruthy();
    expect(view.getByTestId('manage-models-row')).toBeTruthy();
    expect(view.getByText('1.37 GB')).toBeTruthy(); // storage shown on the Manage models row
    expect(view.getByTestId('delete-row')).toBeTruthy();
    expect(view.toJSON()).toMatchSnapshot();
  });
});
