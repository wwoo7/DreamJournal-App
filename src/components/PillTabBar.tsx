// Custom lowercase pill/capsule tab bar (new · archive · analysis · settings).
// A single lavender highlight TRAVELS (springs) to the selected tab; each pill gets a
// subtle press scale. Tab frames are captured via onLayout (parent-relative, same
// space as the absolutely-positioned highlight), so the highlight needs no measuring.
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { useEffect, useRef, useState } from 'react';
import { type LayoutChangeEvent, Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePalette } from '@/design/theme';
import { haptics } from '@/lib/haptics';

import { Txt } from './Txt';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const LABELS: Record<string, string> = {
  new: 'new',
  archive: 'archive',
  analysis: 'analysis',
  settings: 'settings',
};

const SPRING = { damping: 18, stiffness: 200, mass: 1 } as const;
type Frame = { x: number; width: number };

// One tab cell — owns its own press-scale shared value (extracted so the hooks aren't
// called inside the routes .map, keeping rules-of-hooks + lint happy).
function TabPill({
  label,
  focused,
  onLayout,
  onPress,
  testID,
}: {
  label: string;
  focused: boolean;
  onLayout: (e: LayoutChangeEvent) => void;
  onPress: () => void;
  testID: string;
}) {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      testID={testID}
      onLayout={onLayout}
      onPressIn={() => {
        scale.value = withSpring(0.92, SPRING);
      }}
      onPressOut={() => {
        scale.value = withSpring(1, SPRING);
      }}
      onPress={onPress}
      className="flex-1 items-center"
    >
      <Animated.View style={[{ borderRadius: 9999, paddingHorizontal: 12, paddingVertical: 8 }, style]}>
        <Txt variant="callout" className={focused ? 'font-mono-bold text-ink' : 'text-ink-soft'}>
          {label}
        </Txt>
      </Animated.View>
    </Pressable>
  );
}

export function PillTabBar({ state, navigation }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const palette = usePalette();

  const [frames, setFrames] = useState<Frame[]>([]);
  const tx = useSharedValue(0);
  const w = useSharedValue(0);
  const ready = useSharedValue(0); // 0 until the active tab's frame is known (avoids a flash)
  const didInit = useRef(false);

  const setFrame = (index: number, f: Frame) =>
    setFrames((prev) => {
      const next = [...prev];
      next[index] = f;
      return next;
    });

  // Travel to the active tab: snap into place the first time we know its frame, spring
  // on every index change after that.
  useEffect(() => {
    const f = frames[state.index];
    if (!f) return;
    if (!didInit.current) {
      tx.value = f.x;
      w.value = f.width;
      ready.value = 1;
      didInit.current = true;
    } else {
      tx.value = withSpring(f.x, SPRING);
      w.value = withSpring(f.width, SPRING);
    }
  }, [state.index, frames, tx, w, ready]);

  const highlightStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }],
    width: w.value,
    opacity: ready.value,
  }));

  return (
    <View className="bg-paper px-4" style={{ paddingBottom: insets.bottom || 12 }}>
      <View className="flex-row rounded-pill bg-tab-bar p-1.5">
        {/* Moving highlight — rendered first so it sits behind the labels. */}
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              top: 6,
              bottom: 6,
              left: 0,
              borderRadius: 9999,
              backgroundColor: palette.tabActive,
            },
            highlightStyle,
          ]}
        />
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const label = LABELS[route.name] ?? route.name;
          return (
            <TabPill
              key={route.key}
              label={label}
              focused={focused}
              testID={`tab-${route.name}`}
              onLayout={(e) =>
                setFrame(index, { x: e.nativeEvent.layout.x, width: e.nativeEvent.layout.width })
              }
              onPress={() => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) {
                  haptics.selection();
                  navigation.navigate(route.name);
                }
              }}
            />
          );
        })}
      </View>
    </View>
  );
}
