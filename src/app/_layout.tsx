import '@/global.css';

import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { seedDemo } from '@/ai/seedDemo';
import { runMigrations } from '@/db/migrate';
import { ThemeProvider } from '@/design/theme';
import { isDemoMode } from '@/store/useDemoStore';

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    SpaceMono: require('../../assets/fonts/SpaceMono-Regular.ttf'),
    'SpaceMono-Bold': require('../../assets/fonts/SpaceMono-Bold.ttf'),
  });
  // Create tables synchronously before any screen queries, then seed the demo.
  const [migrated] = useState(() => {
    runMigrations();
    return true;
  });

  // Seed the sample journal only when Demo mode is on (Settings → Demo; idempotent).
  // Production starts empty and routes to onboarding.
  useEffect(() => {
    if (migrated && isDemoMode()) void seedDemo();
  }, [migrated]);

  const ready = fontsLoaded && migrated;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
        {ready ? (
          <Stack
            screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}
          >
            <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
            <Stack.Screen
              name="record"
              options={{ presentation: 'fullScreenModal', animation: 'fade' }}
            />
            <Stack.Screen
              name="processing"
              options={{ presentation: 'fullScreenModal', animation: 'fade' }}
            />
            <Stack.Screen name="transcript/[id]" options={{ presentation: 'modal' }} />
            <Stack.Screen name="edit-dream/[id]" options={{ presentation: 'modal' }} />
            <Stack.Screen name="topic/[label]" options={{ presentation: 'modal' }} />
            <Stack.Screen name="chats" options={{ presentation: 'modal' }} />
            <Stack.Screen name="models" options={{ presentation: 'modal' }} />
          </Stack>
        ) : (
          <View className="flex-1 items-center justify-center bg-paper">
            <ActivityIndicator color="#1A1714" />
          </View>
        )}
        </ThemeProvider>
        <StatusBar style="dark" />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
