import { Bungee_400Regular } from '@expo-google-fonts/bungee';
import { PressStart2P_400Regular } from '@expo-google-fonts/press-start-2p';
import {
  Rubik_400Regular,
  Rubik_500Medium,
  Rubik_700Bold,
  Rubik_800ExtraBold,
  Rubik_900Black,
} from '@expo-google-fonts/rubik';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';
import { GlossaryProvider } from '@/src/components/Glossary';
import { initReminders } from '@/src/lib/notifications';
import { initAuth } from '@/src/lib/supabase/sync';
import { useProgressStore } from '@/src/store/progressStore';
import { installWebNoSelect } from '@/src/games/shared/webNoSelect';
import { colors } from '@/src/theme';

installWebNoSelect();

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  anchor: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const refillFuel = useProgressStore((s) => s.refillFuel);
  const hydrated = useProgressStore((s) => s.hydrated);
  const [loaded, error] = useFonts({
    Bungee_400Regular,
    PressStart2P_400Regular,
    Rubik_400Regular,
    Rubik_500Medium,
    Rubik_700Bold,
    Rubik_800ExtraBold,
    Rubik_900Black,
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
      refillFuel();
    }
  }, [loaded, refillFuel]);

  // Start cloud sync and reminders only once saved progress has been loaded.
  useEffect(() => {
    if (!hydrated) return;
    initAuth();
    initReminders();
  }, [hydrated]);

  if (!loaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style="light" />
      <GlossaryProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="unit/[moduleId]/[unitId]" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="scenario/[scenarioId]" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="auth" options={{ presentation: 'modal' }} />
        <Stack.Screen name="auth-callback" />
      </Stack>
      </GlossaryProvider>
    </GestureHandlerRootView>
  );
}
