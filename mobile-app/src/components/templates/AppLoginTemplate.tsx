import React from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PRIMITIVES, THEMES } from '../../theme/tokens';
import { useKconStore } from '../../store/kconStore';
import { MascotImage } from '../atoms';

export interface AppLoginTemplateProps {
  onContinueWithUeh: () => void;
}

function GoogleGIcon() {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24">
      <Path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.24 1.25-.96 2.3-2.04 3.01l3.3 2.56c1.93-1.78 3.04-4.4 3.04-7.51 0-.72-.06-1.42-.19-2.09H12z"
      />
      <Path
        fill="#34A853"
        d="M12 21.5c2.75 0 5.06-.91 6.75-2.46l-3.3-2.56c-.91.61-2.08.98-3.45.98-2.65 0-4.9-1.79-5.7-4.2H2.89v2.64C4.57 19.23 8.01 21.5 12 21.5z"
      />
      <Path
        fill="#4A90E2"
        d="M6.3 13.26A5.64 5.64 0 0 1 6 11.5c0-.61.11-1.2.3-1.76V7.1H2.89A9.49 9.49 0 0 0 1.9 11.5c0 1.53.37 2.98.99 4.4l3.41-2.64z"
      />
      <Path
        fill="#FBBC05"
        d="M12 6.04c1.5 0 2.84.52 3.9 1.53l2.92-2.92C17.05 2.99 14.75 2 12 2 8.01 2 4.57 4.27 2.89 7.1l3.41 2.64c.8-2.41 3.05-3.7 5.7-3.7z"
      />
    </Svg>
  );
}

export function AppLoginTemplate({ onContinueWithUeh }: AppLoginTemplateProps) {
  const themeId = useKconStore((s) => s.ui.theme);
  const tokens = THEMES[themeId];
  const isDark = tokens.isDark;

  const webGlassDockStyle =
    Platform.OS === 'web'
      ? {
          backdropFilter: 'blur(32px) saturate(195%)',
          WebkitBackdropFilter: 'blur(32px) saturate(195%)',
          boxShadow: isDark
            ? '0 22px 48px -16px rgba(0, 0, 0, 0.68), inset 0 1px 0 rgba(255, 255, 255, 0.14)'
            : '0 20px 44px -16px rgba(15, 23, 42, 0.18), inset 0 1.5px 0 rgba(255, 255, 255, 0.96)',
        }
      : {};

  const webSquircleStyle =
    Platform.OS === 'web'
      ? {
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          boxShadow: isDark
            ? '0 18px 36px -12px rgba(0, 0, 0, 0.65)'
            : '0 18px 36px -12px rgba(15, 23, 42, 0.22), inset 0 1px 0 #ffffff',
        }
      : {};

  return (
    <View style={[styles.root, { backgroundColor: isDark ? '#0f1219' : '#f5f5f7' }]}>
      <MascotImage
        name="login-app-art"
        resizeMode="cover"
        accessibilityLabel="KCON Splash Art"
        style={styles.bgArt}
      />

      <LinearGradient
        colors={
          isDark
            ? ['rgba(11,14,24,0.42)', 'rgba(11,14,24,0.18)', 'rgba(11,14,24,0.56)']
            : ['rgba(255,255,255,0.22)', 'rgba(255,255,255,0.04)', 'rgba(255,255,255,0.26)']
        }
        locations={[0, 0.48, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <SafeAreaView style={styles.safeArea}>
        <View style={styles.heroWrap}>
          <View
            style={[
              styles.squircle,
              {
                backgroundColor: isDark
                  ? 'rgba(24, 29, 44, 0.78)'
                  : 'rgba(255, 255, 255, 0.86)',
                borderColor: isDark
                  ? 'rgba(255, 255, 255, 0.18)'
                  : 'rgba(255, 255, 255, 0.95)',
              },
              webSquircleStyle as object,
            ]}
          >
            <MascotImage
              name="dino-orange-trophy"
              size={50}
              accessibilityLabel="KCON"
            />
          </View>

          <Text
            style={[
              styles.brandTitle,
              { color: isDark ? '#ffffff' : '#17181c' },
            ]}
          >
            KCON
          </Text>
          <Text
            style={[
              styles.tagline,
              { color: isDark ? 'rgba(255,255,255,0.84)' : 'rgba(23,24,28,0.78)' },
            ]}
          >
            Chớp một Glance, Chốt từng Chance.
          </Text>
        </View>

        <View style={styles.bottomSection}>
          <View
            style={[
              styles.glassDock,
              {
                backgroundColor: isDark
                  ? 'rgba(20, 24, 36, 0.78)'
                  : 'rgba(255, 255, 255, 0.76)',
                borderColor: isDark
                  ? 'rgba(255, 255, 255, 0.16)'
                  : 'rgba(255, 255, 255, 0.92)',
              },
              webGlassDockStyle as object,
            ]}
          >
            <Text
              style={[
                styles.dockTitle,
                { color: isDark ? '#f3f4f8' : '#17181c' },
              ]}
            >
              Sinh viên UEH
            </Text>
            <Text
              style={[
                styles.dockSub,
                { color: isDark ? '#98a0b0' : '#686d78' },
              ]}
            >
              Đồng bộ lịch học và hoạt động Đoàn – Hội.
            </Text>

            <Pressable
              onPress={onContinueWithUeh}
              accessibilityRole="button"
              accessibilityLabel="Tiếp tục với email UEH"
              testID="ueh-login-button"
              style={({ pressed }) => [
                styles.uehBtn,
                {
                  backgroundColor: isDark ? '#ffffff' : '#17181c',
                  borderColor: isDark
                    ? 'rgba(255,255,255,0.2)'
                    : 'rgba(15,23,42,0.1)',
                  opacity: pressed ? 0.88 : 1,
                },
              ]}
            >
              <View style={styles.googleIconCircle}>
                <GoogleGIcon />
              </View>
              <Text
                style={[
                  styles.uehBtnText,
                  { color: isDark ? '#111318' : '#ffffff' },
                ]}
              >
                Tiếp tục với email UEH
              </Text>
            </Pressable>

            <Text
              style={[
                styles.dockMicro,
                { color: isDark ? '#98a0b0' : '#686d78' },
              ]}
            >
              Tài khoản Google @st.ueh.edu.vn
            </Text>
          </View>

          <View
            style={[
              styles.homeBar,
              {
                backgroundColor: isDark
                  ? 'rgba(255, 255, 255, 0.28)'
                  : 'rgba(15, 23, 42, 0.22)',
              },
            ]}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    position: 'relative',
  },
  bgArt: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  safeArea: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
  },
  heroWrap: {
    marginTop: 48,
    alignItems: 'center',
    gap: 10,
  },
  squircle: {
    width: 68,
    height: 68,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontFamily: PRIMITIVES.fonts.numExtraBold,
    fontSize: 32,
    letterSpacing: -1.2,
    lineHeight: 35,
    marginTop: 2,
  },
  tagline: {
    fontFamily: PRIMITIVES.fonts.viMedium,
    fontSize: 13.5,
  },
  bottomSection: {
    gap: 8,
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
  },
  glassDock: {
    borderRadius: 28,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 16,
    gap: 12,
  },
  dockTitle: {
    fontFamily: PRIMITIVES.fonts.viExtraBold,
    fontSize: 15,
  },
  dockSub: {
    fontFamily: PRIMITIVES.fonts.viMedium,
    fontSize: 12,
    lineHeight: 17,
    marginTop: -6,
  },
  uehBtn: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  googleIconCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uehBtnText: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 13.5,
  },
  dockMicro: {
    fontFamily: PRIMITIVES.fonts.viMedium,
    fontSize: 11,
    textAlign: 'center',
  },
  homeBar: {
    width: 112,
    height: 4,
    borderRadius: 999,
    alignSelf: 'center',
    marginTop: 4,
    marginBottom: 2,
  },
});
