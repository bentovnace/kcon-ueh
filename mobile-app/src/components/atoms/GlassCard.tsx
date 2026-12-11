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
  borderRadius = 22,
}: GlassCardProps) {
  const themeId = useKconStore((s) => s.ui.theme);
  const tokens = THEMES[themeId];

  const shadowStyle: ViewStyle | Record<string, unknown> =
    Platform.OS === 'web'
      ? {
          boxShadow: '0 4px 18px -4px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)',
        }
      : {
          shadowColor: '#0f172a',
          shadowOpacity: 0.05,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 3 },
          elevation: 2,
        };

  return (
    <View
      style={[
        styles.base,
        {
          backgroundColor: tokens.surfaceCard,
          borderColor: tokens.line,
          borderRadius,
          padding,
        },
        shadowStyle as ViewStyle,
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
