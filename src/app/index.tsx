import { Redirect } from 'expo-router';

import { useOnboardingStore } from '@/store/useOnboardingStore';

// First-launch gate: route to onboarding until it's completed, then to the Home tab.
// In dev the demo seed marks onboarding complete (so the populated app shows); the
// __DEV__ "Replay onboarding" row in Settings resets it to revisit this flow.
export default function Index() {
  const complete = useOnboardingStore((s) => s.complete);
  return <Redirect href={complete ? '/new' : '/onboarding'} />;
}
