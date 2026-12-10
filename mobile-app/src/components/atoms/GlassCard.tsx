import React from 'react';
import { Platform, StyleSheet, View, ViewStyle } from 'react-native';
import { THEMES } from '../../theme/tokens';
import { useKconStore } from '../../store/kconStore';

export interface GlassCardProps {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  padding?: number;
  borderRadius?: number;
  strong?: boolean;
}

export function GlassCard({
  children,
  style,
  padding = 14,
  borderRadius = 24,
  strong = false,
}: GlassCardProps) {
  const themeId = useKconStore((s) => s.ui.theme);
  const tokens = THEMES[themeId];

  const webGlassStyle: ViewStyle | Record<string, unknown> =
    Platform.OS === 'web'
      ? {
          backdropFilter: 'blur(22px) saturate(185%)',
          WebkitBackdropFilter: 'blur(22px) saturate(185%)',
          boxShadow: tokens.isDark
            ? '0 10px 26px -12px rgba(0, 0, 0, 0.45)'
            : '0 8px 24px -12px rgba(15, 23, 42, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.85)',
        }
      : {};

  return (
    <View
      style={[
        styles.base,
        {
          backgroundColor: strong ? tokens.surfaceGlassStrong : tokens.surfaceGlass,
          borderColor: tokens.borderGlass,
          borderRadius,
          padding,
        },
        webGlassStyle as ViewStyle,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    overflow: 'hidden',
  },
});
