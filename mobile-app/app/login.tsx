import React, { useEffect, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { AppLoginTemplate } from '../src/components/templates';
import { signInWithUehGoogleCalendarWeb } from '../src/services/googleOAuthWeb';
import { kconApi } from '../src/services/kconApi';
import { useKconStore } from '../src/store/kconStore';
import { PRIMITIVES, THEMES } from '../src/theme/tokens';

export default function LoginScreen() {
  const router = useRouter();
  const themeId = useKconStore((s) => s.ui.theme);
  const uehProviderStatus = useKconStore((s) => s.uehProviderStatus);
  const toastMessage = useKconStore((s) => s.ui.toastMessage);
  const loadUehProviderStatus = useKconStore((s) => s.loadUehProviderStatus);
  const loginWithOAuth = useKconStore((s) => s.loginWithOAuth);
  const loginWithUeh = useKconStore((s) => s.loginWithUeh);
  const showToast = useKconStore((s) => s.showToast);
  const clearToast = useKconStore((s) => s.clearToast);
  const tokens = THEMES[themeId];

  const [busy, setBusy] = useState(false);
  const [nativeModalOpen, setNativeModalOpen] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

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
      setModalError(null);
      setNativeModalOpen(true);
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

  const handleNativeEmailLogin = async () => {
    const clean = emailInput.trim().toLowerCase();
    if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.edu(\.[a-z]{2,})?$/i.test(clean)) {
      setModalError('Vui lòng nhập email UEH hợp lệ (@st.ueh.edu.vn hoặc .edu).');
      return;
    }
    setBusy(true);
    setModalError(null);
    try {
      await loginWithUeh(clean, nameInput.trim() || undefined);
      setNativeModalOpen(false);
      router.replace('/(tabs)');
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Đăng nhập UEH thất bại.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <AppLoginTemplate onContinueWithUeh={() => void handleContinue()} />

      <Modal
        visible={nativeModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setNativeModalOpen(false)}
      >
        <View style={styles.backdrop}>
          <View
            style={[
              styles.sheet,
              { backgroundColor: tokens.surfaceCard, borderColor: tokens.line },
            ]}
          >
            <View style={styles.head}>
              <Text style={[styles.title, { color: tokens.textPrimary }]}>
                Đăng nhập Sinh viên UEH
              </Text>
              <Pressable onPress={() => setNativeModalOpen(false)}>
                <Text style={[styles.close, { color: tokens.textSecondary }]}>✕</Text>
              </Pressable>
            </View>

            <Text style={[styles.sub, { color: tokens.textSecondary }]}>
              Nhập email @st.ueh.edu.vn của bạn để đồng bộ cơ hội KQM, bảng ĐRL &amp; Widget.
            </Text>

            {modalError ? (
              <Text style={[styles.err, { color: tokens.urgencyHot }]}>{modalError}</Text>
            ) : null}

            <TextInput
              value={emailInput}
              onChangeText={setEmailInput}
              placeholder="mssv@st.ueh.edu.vn"
              placeholderTextColor={tokens.textSecondary}
              keyboardType="email-address"
              autoCapitalize="none"
              style={[
                styles.input,
                {
                  color: tokens.textPrimary,
                  borderColor: tokens.line,
                  backgroundColor: tokens.surfaceSubtle,
                },
              ]}
            />

            <TextInput
              value={nameInput}
              onChangeText={setNameInput}
              placeholder="Họ và tên (tùy chọn)"
              placeholderTextColor={tokens.textSecondary}
              style={[
                styles.input,
                {
                  color: tokens.textPrimary,
                  borderColor: tokens.line,
                  backgroundColor: tokens.surfaceSubtle,
                },
              ]}
            />

            <Pressable
              disabled={busy}
              onPress={() => void handleNativeEmailLogin()}
              style={[styles.btn, { backgroundColor: tokens.brand, opacity: busy ? 0.7 : 1 }]}
            >
              <Text style={styles.btnText}>
                {busy ? 'Đang đăng nhập...' : 'Vào KCON ngay'}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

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
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.52)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  sheet: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    gap: 10,
  },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontFamily: PRIMITIVES.fonts.viExtraBold,
    fontSize: 16,
  },
  close: {
    fontSize: 16,
    padding: 4,
  },
  sub: {
    fontFamily: PRIMITIVES.fonts.viRegular,
    fontSize: 12,
    lineHeight: 17,
  },
  err: {
    fontFamily: PRIMITIVES.fonts.viSemiBold,
    fontSize: 12,
  },
  input: {
    fontFamily: PRIMITIVES.fonts.viMedium,
    fontSize: 13,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  btn: {
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 2,
  },
  btnText: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 13,
    color: '#ffffff',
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
