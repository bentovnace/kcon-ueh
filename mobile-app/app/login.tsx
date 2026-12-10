import React, { useState } from 'react';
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
import { useKconStore } from '../src/store/kconStore';
import { PRIMITIVES, THEMES } from '../src/theme/tokens';

export default function LoginScreen() {
  const router = useRouter();
  const themeId = useKconStore((s) => s.ui.theme);
  const uehProviderStatus = useKconStore((s) => s.uehProviderStatus);
  const loginWithOAuth = useKconStore((s) => s.loginWithOAuth);
  const loginWithUeh = useKconStore((s) => s.loginWithUeh);
  const tokens = THEMES[themeId];

  const [modalOpen, setModalOpen] = useState(false);
  const [clientIdInput, setClientIdInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const envClientId =
    (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_GOOGLE_CLIENT_ID) ||
    uehProviderStatus?.googleClientId ||
    '';

  const runOAuthLogin = async (cid: string) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const oauth = await signInWithUehGoogleCalendarWeb(cid);
      await loginWithOAuth(oauth);
      setModalOpen(false);
      router.replace('/(tabs)');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Xác thực Google OAuth thất bại.');
      setModalOpen(true);
    } finally {
      setBusy(false);
    }
  };

  const handleContinue = async () => {
    if (Platform.OS === 'web' && envClientId.trim()) {
      await runOAuthLogin(envClientId);
      return;
    }
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleEmailSubmit = async () => {
    const clean = emailInput.trim().toLowerCase();
    if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.edu(\.[a-z]{2,})?$/i.test(clean)) {
      setErrorMsg('Vui lòng nhập đúng email UEH (@st.ueh.edu.vn hoặc .edu).');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      await loginWithUeh(clean, nameInput.trim() || undefined);
      setModalOpen(false);
      router.replace('/(tabs)');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <AppLoginTemplate onContinueWithUeh={() => void handleContinue()} />

      <Modal
        visible={modalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setModalOpen(false)}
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
              <Pressable onPress={() => setModalOpen(false)}>
                <Text style={[styles.close, { color: tokens.textSecondary }]}>✕</Text>
              </Pressable>
            </View>

            {errorMsg ? (
              <Text style={[styles.err, { color: tokens.urgencyHot }]}>{errorMsg}</Text>
            ) : null}

            {Platform.OS === 'web' && (
              <View style={styles.block}>
                <Text style={[styles.label, { color: tokens.textSecondary }]}>
                  Google OAuth Client ID (kết nối luôn Google Calendar)
                </Text>
                <TextInput
                  value={clientIdInput}
                  onChangeText={setClientIdInput}
                  placeholder="xxx.apps.googleusercontent.com"
                  placeholderTextColor={tokens.textSecondary}
                  style={[
                    styles.input,
                    {
                      color: tokens.textPrimary,
                      borderColor: tokens.line,
                      backgroundColor: tokens.surfaceSubtle,
                    },
                  ]}
                  autoCapitalize="none"
                />
                <Pressable
                  disabled={busy}
                  onPress={() => void runOAuthLogin(clientIdInput)}
                  style={[styles.btn, { backgroundColor: tokens.brand }]}
                >
                  <Text style={styles.btnText}>Kết nối Google OAuth &amp; Calendar</Text>
                </Pressable>
              </View>
            )}

            <View style={[styles.block, styles.divider, { borderColor: tokens.line }]}>
              <Text style={[styles.label, { color: tokens.textSecondary }]}>
                Hoặc nhập email @st.ueh.edu.vn của bạn
              </Text>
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
                onPress={() => void handleEmailSubmit()}
                style={[
                  styles.btn,
                  {
                    backgroundColor: tokens.surfaceSubtle,
                    borderColor: tokens.line,
                    borderWidth: 1,
                  },
                ]}
              >
                <Text style={[styles.btnText, { color: tokens.textPrimary }]}>
                  Tiếp tục với email UEH này
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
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
    gap: 12,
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
  err: {
    fontFamily: PRIMITIVES.fonts.viSemiBold,
    fontSize: 12,
  },
  block: {
    gap: 8,
  },
  divider: {
    borderTopWidth: 1,
    paddingTop: 12,
  },
  label: {
    fontFamily: PRIMITIVES.fonts.viSemiBold,
    fontSize: 11.5,
  },
  input: {
    fontFamily: PRIMITIVES.fonts.viMedium,
    fontSize: 12.5,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  btn: {
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
  },
  btnText: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 12.5,
    color: '#ffffff',
  },
});
