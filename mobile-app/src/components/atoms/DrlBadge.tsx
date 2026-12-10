import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { PRIMITIVES, THEMES } from '../../theme/tokens';
import { useKconStore } from '../../store/kconStore';

export type DrlBadgeVariant = 'brand' | 'free' | 'conflict' | 'doneDrl' | 'teal' | 'hero';

export interface DrlBadgeProps {
  label: string;
  variant?: DrlBadgeVariant;
  icon?: React.ReactNode;
  style?: ViewStyle;
}

export function DrlBadge({
  label,
  variant = 'brand',
  icon,
  style,
}: DrlBadgeProps) {
  const themeId = useKconStore((s) => s.ui.theme);
  const tokens = THEMES[themeId];

  let bg = tokens.brandSoft;
  let color = tokens.brand;

  switch (variant) {
    case 'free':
      bg = tokens.drlCompletedSoft;
      color = tokens.scheduleFree;
      break;
    case 'conflict':
      bg = tokens.scheduleConflictSoft;
      color = tokens.isDark ? '#fbbf24' : '#b45309';
      break;
    case 'doneDrl':
      bg = tokens.periwinkleSoft;
      color = tokens.periwinkle;
      break;
    case 'teal':
      bg = tokens.tealSoft;
      color = tokens.isDark ? '#5eead4' : '#0a7e8a';
      break;
    case 'hero':
      bg = 'rgba(255, 255, 255, 0.22)';
      color = '#ffffff';
      break;
    default:
      break;
  }

  return (
    <View style={[styles.badge, { backgroundColor: bg }, style]}>
      {icon ? <View style={styles.icon}>{icon}</View> : null}
      <Text numberOfLines={1} style={[styles.text, { color }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 999,
  },
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 10.5,
  },
});
