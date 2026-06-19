// Typography primitive — monospace throughout (Space Mono). Variants map to the
// type scale + weight + a default semantic color; pass className to override.
import { Text, type TextProps } from 'react-native';

export type TxtVariant =
  | 'largeTitle'
  | 'title'
  | 'headline'
  | 'prompt'
  | 'body'
  | 'callout'
  | 'label'
  | 'micro';

const VARIANT: Record<TxtVariant, string> = {
  largeTitle: 'font-mono-bold text-large-title text-ink',
  title: 'font-mono-bold text-title text-ink',
  headline: 'font-mono-bold text-headline text-ink',
  prompt: 'font-mono text-headline text-ink', // full-screen flow prompt (regular weight)
  body: 'font-mono text-body text-ink-soft',
  callout: 'font-mono text-callout text-ink-soft',
  label: 'font-mono text-label text-muted',
  micro: 'font-mono text-micro text-muted',
};

export interface TxtProps extends TextProps {
  variant?: TxtVariant;
}

export function Txt({ variant = 'body', className, ...rest }: TxtProps) {
  return <Text className={`${VARIANT[variant]} ${className ?? ''}`} {...rest} />;
}
