// Screen wrapper — paper background + safe area, optionally scrolling. Horizontal
// padding matches the mockup's generous margins.
import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { type Edge, SafeAreaView } from 'react-native-safe-area-context';

export interface ScreenProps {
  children: ReactNode;
  scroll?: boolean;
  edges?: readonly Edge[];
  contentClassName?: string;
  testID?: string;
}

export function Screen({
  children,
  scroll = false,
  edges = ['top'],
  contentClassName,
  testID,
}: ScreenProps) {
  return (
    <SafeAreaView edges={edges} className="flex-1 bg-paper" testID={testID}>
      {scroll ? (
        <ScrollView
          contentContainerClassName={`px-6 pt-3 pb-10 ${contentClassName ?? ''}`}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View className={`flex-1 px-6 pt-3 ${contentClassName ?? ''}`}>{children}</View>
      )}
    </SafeAreaView>
  );
}
