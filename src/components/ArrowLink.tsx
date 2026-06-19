// Text link with the design's literal "→" glyph. Leading arrow ("→ learn more")
// or trailing ("Explore archive →").
import { Pressable } from 'react-native';

import { Txt, type TxtVariant } from './Txt';

export interface ArrowLinkProps {
  label: string;
  onPress?: () => void;
  trailing?: boolean;
  variant?: TxtVariant;
  className?: string;
  testID?: string;
}

export function ArrowLink({
  label,
  onPress,
  trailing = false,
  variant = 'callout',
  className,
  testID,
}: ArrowLinkProps) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" testID={testID}>
      <Txt variant={variant} className={`text-ink ${className ?? ''}`}>
        {trailing ? `${label} →` : `→ ${label}`}
      </Txt>
    </Pressable>
  );
}
