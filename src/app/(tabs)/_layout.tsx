import { Tabs } from 'expo-router';

import { PillTabBar } from '@/components';

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <PillTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="new" />
      <Tabs.Screen name="archive" />
      <Tabs.Screen name="analysis" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}
