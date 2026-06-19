// Off-white rounded card on cream paper, with the design's quiet shadow.
import type { ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';

export interface CardProps extends ViewProps {
  children: ReactNode;
}

export function Card({ children, className, style, ...rest }: CardProps) {
  return (
    <View
      className={`rounded-card border border-hairline bg-card ${className ?? ''}`}
      style={[{ boxShadow: '0px 3px 10px rgba(26, 23, 20, 0.05)' }, style]}
      {...rest}
    >
      {children}
    </View>
  );
}
