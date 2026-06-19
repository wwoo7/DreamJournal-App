// Centered empty/zero state — title + optional subtitle + optional action.
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Txt } from './Txt';

export interface EmptyStateProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  testID?: string;
}

export function EmptyState({ title, subtitle, action, testID }: EmptyStateProps) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 }} testID={testID}>
      <Txt variant="title" style={{ textAlign: 'center' }}>
        {title}
      </Txt>
      {subtitle ? (
        <Txt variant="callout" style={{ textAlign: 'center' }}>
          {subtitle}
        </Txt>
      ) : null}
      {action ? <View style={{ marginTop: 12 }}>{action}</View> : null}
    </View>
  );
}
