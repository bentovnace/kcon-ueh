import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppLoginTemplate } from '../src/components/templates';
import { signInWithUehGoogleCalendarWeb } from '../src/services/googleOAuthWeb';
import { kconApi } from '../src/services/kconApi';
import { useKconStore } from '../src/store/kconStore';
import { PRIMITIVES } from '../src/theme/tokens';

function resolveBackendBaseUrl(): string {
  const fromEnv =
    typeof process !== 'undefined' && process.env
      ? process.env.EXPO_PUBLIC_API_URL
      : undefined;
  return (fromEnv || 'https://kcon-backend.onrender.com').trim().replace(/\/+$/, '');
}

export default function LoginScreen() {
  const router = useRouter();
  const uehProviderStatus = useKconStore((s) => s.uehProviderStatus);
  const toastMessage = useKconStore((s) => s.ui.toastMessage);
  const loadUehProviderStatus = useKconStore((s) => s.loadUehProviderStatus);
  const refreshFromBackend = useKconStore((s) => s.refreshFromBackend);
  const loginWithOAuth = useKconStore((s) => s.loginWithOAuth);
  const showToast = useKconStore((s) => s.showToast);
  const clearToast = useKconStore((s) => s.clearToast);

  const [busy, setBusy] = useState(false);
  const awaitingNativeOAuthRef = useRef(false);

  const inlineGoogleClientId =
    typeof process !== 'undefined' && process.env
      ? process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID
      : undefined;

  useEffect(() => {
    void loadUehProviderStatus();
  }, [loadUehProviderStatus]);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => clearToast(), 3200);
    return () => clearTimeout(t);
  }, [toastMessage, clearToast]);

  const completeNativeOAuthReturn = useCallback(
    async (callbackUrl?: string) => {
      if (Platform.OS === 'web') return;
      if (callbackUrl && callbackUrl.includes('ok=0')) {
        awaitingNativeOAuthRef.current = false;
        showToast('Đăng nhập Google đã bị hủy hoặc chưa hoàn tất.');
        return;
      }
      if (!awaitingNativeOAuthRef.current && !callbackUrl?.includes('auth-callback')) {
        return;
      }
      awaitingNativeOAuthRef.current = false;
      setBusy(true);
      try {
        await refreshFromBackend();
        const auth = useKconStore.getState().auth;
        if (auth.isSignedIn) {
          showToast(
            auth.lastError
              ? `⚠ ${auth.lastError}`
              : `Đã đăng nhập ${auth.userName} · Đã kết nối`,
          );
          router.replace('/(tabs)');
        }
      } finally {
        setBusy(false);
      }
    },
    [refreshFromBackend, router, showToast],
  );

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const linkSub = Linking.addEventListener('url', (event) => {
      if (event.url.includes('auth-callback')) {
        void completeNativeOAuthReturn(event.url);
      }
    });
    const appSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && awaitingNativeOAuthRef.current) {
        void completeNativeOAuthReturn();
      }
    });
    return () => {
      linkSub.remove();
      appSub.remove();
    };
  }, [completeNativeOAuthReturn]);

  const handleContinue = async () => {
    if (busy) return;

    if (Platform.OS !== 'web') {
      awaitingNativeOAuthRef.current = true;
      setBusy(true);
      try {
        const startUrl = `${resolveBackendBaseUrl()}/api/auth/google/start?source=mobile`;
        await Linking.openURL(startUrl);
      } catch (err) {
        awaitingNativeOAuthRef.current = false;
        showToast(
          err instanceof Error
            ? err.message
            : 'Không thể mở trình duyệt đăng nhập Google.',
        );
      } finally {
        setBusy(false);
      }
      return;
    }

    setBusy(true);
    try {
      let clientId = (inlineGoogleClientId || uehProviderStatus?.googleClientId || '').trim();
      if (!clientId) {
        try {
          const status = await kconApi.getUehProviderStatus();
          clientId = (status.googleClientId || '').trim();
        } catch {
          // handled below
        }
      }

      if (!clientId) {
        showToast('Hệ thống chưa cấu hình Google OAuth Client ID.');
        return;
      }

      const oauth = await signInWithUehGoogleCalendarWeb(clientId);
      await loginWithOAuth(oauth);
      router.replace('/(tabs)');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Đăng nhập Google không thành công.';
      showToast(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <AppLoginTemplate onContinueWithUeh={() => void handleContinue()} />

      {toastMessage ? (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  toast: {
    position: 'absolute',
    bottom: 28,
    alignSelf: 'center',
    backgroundColor: '#1f1b18',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    maxWidth: '90%',
  },
  toastText: {
    fontFamily: PRIMITIVES.fonts.viSemiBold,
    fontSize: 12,
    color: '#ffffff',
    textAlign: 'center',
  },
});
