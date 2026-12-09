import { Tabs } from 'expo-router';
import { ForgeTabBar } from '@/src/components/ForgeTabBar';
import { colors, useLayout } from '@/src/theme';

export default function TabLayout() {
  const { wide } = useLayout();
  return (
    <Tabs
      tabBar={(props) => <ForgeTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarPosition: wide ? 'left' : 'bottom',
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Learn' }} />
      <Tabs.Screen name="practice" options={{ title: 'Practice' }} />
      <Tabs.Screen name="arcade" options={{ title: 'Arcade' }} />
      <Tabs.Screen name="patches" options={{ title: 'Patches' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
