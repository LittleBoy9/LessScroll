import { useFonts } from 'expo-font';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { useDetectionSync } from '@/features/detection/useDetectionSync';
import { useEveningCheckIn } from '@/features/notifications/eveningCheckIn';
import { useSettings } from '@/features/settings/store';
import { colors } from '@/theme';
import { fontAssets } from '@/theme/fonts';

// Keep the splash screen up until fonts are ready, so text never flashes in the wrong face.
SplashScreen.preventAutoHideAsync();

const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: colors.ember,
    background: colors.night,
    card: colors.dusk,
    text: colors.text,
    border: colors.line,
  },
};

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const onboardingComplete = useSettings((s) => s.onboardingComplete);
  useDetectionSync();
  const ready = fontsLoaded || fontError !== null;

  useEffect(() => {
    if (fontError) console.warn('Fonts failed to load, using system fonts.', fontError);
    if (ready) SplashScreen.hideAsync();
  }, [ready, fontError]);

  if (!ready) return null;

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.night } }}>
        <Stack.Protected guard={onboardingComplete}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="ui-gallery" />
          <Stack.Screen name="detection-lab" />
          <Stack.Screen name="pause" options={{ animation: 'fade' }} />
          <Stack.Screen name="unlock" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="read" options={{ animation: 'fade', contentStyle: { backgroundColor: colors.paper } }} />
          <Stack.Screen name="swap/[id]" />
          <Stack.Screen name="reflect" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="protection" />
        </Stack.Protected>
        <Stack.Protected guard={!onboardingComplete}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
      </Stack>
      <NotificationBridge />
    </ThemeProvider>
  );
}

/** Rendered after the navigator so notification taps can navigate safely. */
function NotificationBridge() {
  useEveningCheckIn();
  return null;
}
