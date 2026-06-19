// A settings row: a left label and either a right value, a custom right element,
// or (for the Data actions) a label that is itself the action.
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Txt } from './Txt';

export interface SettingsRowProps {
  label: string;
  value?: string;
  right?: ReactNode;
  onPress?: () => void;
  tone?: 'default' | 'action' | 'danger';
  testID?: string;
}

export function SettingsRow({ label, value, right, onPress, tone = 'default', testID }: SettingsRowProps) {
  const labelClass =
    tone === 'danger' ? 'text-danger' : tone === 'action' ? 'text-ink' : 'text-muted';

  const body = (
    <View className="flex-row items-center justify-between" style={{ paddingVertical: 18 }}>
      <Txt variant="callout" className={labelClass}>
        {label}
      </Txt>
      {right ? (
        right
      ) : value != null ? (
        <Txt variant="callout" className="text-ink">
          {value}
        </Txt>
      ) : null}
    </View>
  );

  return onPress ? (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={value != null ? `${label}: ${value}` : label}
      testID={testID}
    >
      {body}
    </Pressable>
  ) : (
    <View testID={testID}>{body}</View>
  );
}
