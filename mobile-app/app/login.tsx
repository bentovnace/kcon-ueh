import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppLoginTemplate } from '../src/components/templates';
import { signInWithUehGoogleCalendarWeb } from '../src/services/googleOAuthWeb';
import { kconApi } from '../src/services/kconApi';
import { useKconStore } from '../src/store/kconStore';
import { PRIMITIVES } from '../src/theme/tokens';

export default function LoginScreen() {
  const router = useRouter();
  const uehProviderStatus = useKconStore((s) => s.uehProviderStatus);
  const toastMessage = useKconStore((s) => s.ui.toastMessage);
  const loadUehProviderStatus = useKconStore((s) => s.loadUehProviderStatus);
  const loginWithOAuth = useKconStore((s) => s.loginWithOAuth);
  const showToast = useKconStore((s) => s.showToast);
  const clearToast = useKconStore((s) => s.clearToast);
  const [busy, setBusy] = useState(false);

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

  const handleContinue = async () => {
    if (busy) return;
    if (Platform.OS !== 'web') {
      showToast('Vui lòng đăng nhập qua bản Web hoặc cấu hình Google OAuth Native.');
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
      const msg = err instanceof Error ? err.message : 'Đăng nhập Google UEH không thành công.';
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
