import { describe, expect, it } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { Text } from 'react-native';

import tokens from '@/design/tokens';
import { OnboardingView } from '@/screens/OnboardingView';

const palette = tokens.themes.vibrant;

describe('OnboardingView', () => {
  it('renders the welcome step (progress, title, footer) with no back', async () => {
    const view = await render(
      <OnboardingView
        step={0}
        stepCount={5}
        title="Dream Journal"
        subtitle="Capture your dreams by voice."
        palette={palette}
        onContinue={() => {}}
        continueLabel="Get started"
        testID="onboarding-screen"
      />,
    );
    expect(view.getByTestId('onboarding-screen')).toBeTruthy();
    expect(view.getByText('Dream Journal')).toBeTruthy();
    expect(view.getByTestId('onb-continue')).toBeTruthy();
    expect(view.queryByTestId('onb-back')).toBeNull();
    expect(view.toJSON()).toMatchSnapshot();
  });

  it('renders a later step with a back control and a disabled Continue', async () => {
    const view = await render(
      <OnboardingView
        step={3}
        stepCount={5}
        title="Microphone"
        palette={palette}
        onBack={() => {}}
        onContinue={() => {}}
        continueLabel="Continue"
        continueEnabled={false}
        testID="onboarding-screen"
      >
        <Text>step body</Text>
      </OnboardingView>,
    );
    expect(view.getByTestId('onb-back')).toBeTruthy();
    expect(view.getByText('step body')).toBeTruthy();
    expect(view.toJSON()).toMatchSnapshot();
  });
});
