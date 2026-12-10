import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PRIMITIVES, THEMES } from '../../theme/tokens';
import { useKconStore } from '../../store/kconStore';
import { StatusDot } from '../atoms';

export interface WeekDayPillProps {
  label: string;
  dateNum: string;
  active: boolean;
  hasPersonal: boolean;
  hasKcon: boolean;
  onPress: () => void;
}

export function WeekDayPill({
  label,
  dateNum,
  active,
  hasPersonal,
  hasKcon,
  onPress,
}: WeekDayPillProps) {
  const themeId = useKconStore((s) => s.ui.theme);
  const tokens = THEMES[themeId];

  const bg = active
    ? tokens.isDark
      ? '#ffffff'
      : '#17181c'
    : tokens.isDark
      ? 'rgba(255,255,255,0.06)'
      : 'rgba(255,255,255,0.48)';
  const border = active
    ? bg
    : tokens.isDark
      ? 'rgba(255,255,255,0.12)'
      : 'rgba(255,255,255,0.75)';
  const labelColor = active
    ? tokens.isDark
      ? '#555555'
      : 'rgba(255,255,255,0.78)'
    : tokens.textSecondary;
  const numColor = active
    ? tokens.isDark
      ? '#111111'
      : '#ffffff'
    : tokens.textPrimary;

  return (
    <Pressable
      onPress={onPress}
      style={[styles.pill, { backgroundColor: bg, borderColor: border }]}
    >
      <Text style={[styles.dayLabel, { color: labelColor }]}>{label}</Text>
      <Text style={[styles.dateNum, { color: numColor }]}>{dateNum}</Text>
      <View style={styles.dots}>
        {hasPersonal ? (
          <StatusDot
            size={4.5}
            color={active ? tokens.brand : tokens.periwinkle}
          />
        ) : null}
        {hasKcon ? (
          <StatusDot
            size={4.5}
            color={active ? tokens.brand : tokens.drlCompleted}
          />
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 7,
    paddingHorizontal: 2,
    alignItems: 'center',
  },
  dayLabel: {
    fontFamily: PRIMITIVES.fonts.viSemiBold,
    fontSize: 10,
  },
  dateNum: {
    fontFamily: PRIMITIVES.fonts.numBold,
    fontSize: 13,
    marginTop: 1,
  },
  dots: {
    flexDirection: 'row',
    gap: 3,
    marginTop: 4,
    minHeight: 5,
    alignItems: 'center',
  },
});
