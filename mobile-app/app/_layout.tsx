import React, { useEffect } from 'react';
import { Platform } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as Linking from 'expo-linking';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  BeVietnamPro_400Regular,
  BeVietnamPro_500Medium,
  BeVietnamPro_600SemiBold,
  BeVietnamPro_700Bold,
  BeVietnamPro_800ExtraBold,
} from '@expo-google-fonts/be-vietnam-pro';
import {
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import {
  Ubuntu_500Medium,
  Ubuntu_700Bold,
} from '@expo-google-fonts/ubuntu';
import { THEMES } from '../src/theme/tokens';
import { SheetTab } from '../src/types/kcon';
import { useKconStore } from '../src/store/kconStore';
import {
  attachKconNotificationResponseListener,
  configureKconNotifications,
  dispatchKconLocalNotification,
} from '../src/widgets/notificationCategories';

void SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const themeId = useKconStore((s) => s.ui.theme);
  const initialize = useKconStore((s) => s.initialize);
  const startSseSync = useKconStore((s) => s.startSseSync);
  const openSheet = useKconStore((s) => s.openSheet);
  const tokens = THEMES[themeId];

  const [fontsLoaded, fontError] = useFonts({
    BeVietnamPro_400Regular,
    BeVietnamPro_500Medium,
    BeVietnamPro_600SemiBold,
    BeVietnamPro_700Bold,
    BeVietnamPro_800ExtraBold,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
    Ubuntu_500Medium,
    Ubuntu_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    void initialize();
    const stopSse = startSseSync();
    void configureKconNotifications();
    const stopNotif = attachKconNotificationResponseListener();

    let lastSeenTopNotifId = useKconStore.getState().notifications[0]?.id;
    const unsubNotifWatch = useKconStore.subscribe((state) => {
      const top = state.notifications[0];
      if (
        Platform.OS !== 'web' &&
        top &&
        top.id !== lastSeenTopNotifId &&
        !top.resolved
      ) {
        lastSeenTopNotifId = top.id;
        void dispatchKconLocalNotification(top);
      } else if (top) {
        lastSeenTopNotifId = top.id;
      }
    });

    const handleDeepLink = (url: string | null) => {
      if (!url) return;
      const parsed = Linking.parse(url);
      if (parsed.hostname === 'activity' && parsed.path) {
        openSheet('detail', parsed.path.replace(/^\/+/, ''));
      } else if (parsed.hostname === 'sheet' && parsed.path) {
        const tab = parsed.path.replace(/^\/+/, '') as SheetTab;
        if (['detail', 'week', 'drl', 'saved'].includes(tab)) {
          openSheet(tab);
        }
      }
    };

    void Linking.getInitialURL().then(handleDeepLink);
    const linkSub = Linking.addEventListener('url', ({ url }) =>
      handleDeepLink(url),
    );

    return () => {
      stopSse();
      stopNotif();
      unsubNotifWatch();
      linkSub.remove();
    };
  }, [initialize, startSseSync, openSheet]);

  if (!fontsLoaded && !fontError && Platform.OS !== 'web') {
    return null;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style={tokens.isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="(tabs)" />
      </Stack>
    </SafeAreaProvider>
  );
}
