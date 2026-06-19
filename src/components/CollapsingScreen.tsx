// iOS-style collapsing large-title screen, built in reanimated so it keeps the mono /
// cream design (the native large title won't render a JS-loaded font). A big title sits
// at the top of the scroll content and scrolls away; a sticky bar stays pinned with an
// always-visible back control + optional right action, and a small title that fades in
// once the large title scrolls under it. A hairline appears under the bar when scrolled.
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePalette } from '@/design/theme';

import { Txt } from './Txt';

const BAR = 46; // pinned button-row height

export interface CollapsingScreenProps {
  title: string;
  onBack?: () => void;
  right?: ReactNode;
  children: ReactNode;
  contentStyle?: object;
  testID?: string;
}

export function CollapsingScreen({
  title,
  onBack,
  right,
  children,
  contentStyle,
  testID,
}: CollapsingScreenProps) {
  const insets = useSafeAreaInsets();
  const palette = usePalette();
  const scrollY = useSharedValue(0);

  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });

  const fade = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [16, 46], [0, 1], Extrapolation.CLAMP),
  }));

  return (
    <View className="flex-1 bg-paper" testID={testID}>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          { paddingTop: insets.top + BAR, paddingHorizontal: 24, paddingBottom: 40 },
          contentStyle,
        ]}
      >
        <Txt variant="largeTitle" style={{ marginBottom: 16 }} testID="screen-title">
          {title}
        </Txt>
        {children}
      </Animated.ScrollView>

      <View
        pointerEvents="box-none"
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top + BAR }}
      >
        <Animated.View
          style={[
            {
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: palette.paper,
              borderBottomWidth: 1,
              borderBottomColor: palette.hairline,
            },
            fade,
          ]}
        />
        <View
          className="flex-row items-center"
          style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: BAR, paddingHorizontal: 16 }}
        >
          {onBack ? (
            <Pressable
              onPress={onBack}
              hitSlop={14}
              accessibilityRole="button"
              accessibilityLabel="Back"
              testID="header-back"
            >
              <Txt variant="title" className="text-ink">
                ←
              </Txt>
            </Pressable>
          ) : null}
          <Animated.View
            pointerEvents="none"
            style={[{ position: 'absolute', left: 0, right: 0, alignItems: 'center' }, fade]}
          >
            <Txt variant="headline" numberOfLines={1}>
              {title}
            </Txt>
          </Animated.View>
          <View style={{ flex: 1 }} />
          {right}
        </View>
      </View>
    </View>
  );
}
