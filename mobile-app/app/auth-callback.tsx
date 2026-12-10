import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useKconStore } from '../src/store/kconStore';
import { PRIMITIVES, THEMES } from '../src/theme/tokens';

export default function AuthCallbackScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ ok?: string }>();
  const themeId = useKconStore((s) => s.ui.theme);
  const refreshFromBackend = useKconStore((s) => s.refreshFromBackend);
  const showToast = useKconStore((s) => s.showToast);
  const tokens = THEMES[themeId];

  useEffect(() => {
    let active = true;
    void (async () => {
      if (params.ok === '0') {
        showToast('Đăng nhập Google đã bị hủy.');
        if (active) router.replace('/login');
        return;
      }
      await refreshFromBackend();
      if (!active) return;
      const auth = useKconStore.getState().auth;
      if (auth.isSignedIn) {
        showToast(`Đã đăng nhập ${auth.userName} & đồng bộ Google Calendar`);
        router.replace('/(tabs)');
      } else {
        router.replace('/login');
      }
    })();
    return () => {
      active = false;
    };
  }, [params.ok, refreshFromBackend, router, showToast]);

  return (
    <View style={[styles.wrap, { backgroundColor: tokens.surfaceCanvas }]}>
      <ActivityIndicator size="large" color={tokens.brand} />
      <Text style={[styles.text, { color: tokens.textPrimary }]}>
        Đang hoàn tất đăng nhập Google &amp; đồng bộ Calendar...
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 14,
  },
  text: {
    fontFamily: PRIMITIVES.fonts.viSemiBold,
    fontSize: 14,
    textAlign: 'center',
  },
});
