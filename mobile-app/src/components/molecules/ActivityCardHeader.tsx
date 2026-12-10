import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, Check, Clock } from 'lucide-react-native';
import { PRIMITIVES, THEMES } from '../../theme/tokens';
import { useKconStore } from '../../store/kconStore';
import { DrlBadge } from '../atoms';

export interface ActivityCardHeaderProps {
  countdownLabel: string;
  drlLabel: string;
  conflictSummary: string;
  hasConflict: boolean;
  isDrlDone: boolean;
  title: string;
  metaLine: string;
  isHero?: boolean;
}

export function ActivityCardHeader({
  countdownLabel,
  drlLabel,
  conflictSummary,
  hasConflict,
  isDrlDone,
  title,
  metaLine,
  isHero = false,
}: ActivityCardHeaderProps) {
  const themeId = useKconStore((s) => s.ui.theme);
  const tokens = THEMES[themeId];

  const badgeTextColor = isHero ? '#ffffff' : tokens.brand;

  return (
    <View style={styles.wrap}>
      <View style={styles.badges}>
        <DrlBadge
          label={countdownLabel}
          variant={isHero ? 'hero' : 'brand'}
          icon={<Clock size={11} color={badgeTextColor} />}
        />
        <DrlBadge label={drlLabel} variant={isHero ? 'hero' : 'brand'} />
        <DrlBadge
          label={conflictSummary}
          variant={hasConflict ? 'conflict' : 'free'}
          icon={
            hasConflict ? (
              <AlertTriangle size={11} color={tokens.isDark ? '#fbbf24' : '#b45309'} />
            ) : (
              <Check size={11} color={tokens.scheduleFree} />
            )
          }
          style={
            isHero && !hasConflict
              ? { backgroundColor: 'rgba(255, 255, 255, 0.94)' }
              : undefined
          }
        />
        {isDrlDone ? (
          <DrlBadge label="Đủ ĐRL" variant={isHero ? 'hero' : 'doneDrl'} />
        ) : null}
      </View>

      <View>
        <Text
          style={[
            styles.title,
            { color: isHero ? tokens.textOnBrand : tokens.textPrimary },
          ]}
        >
          {title}
        </Text>
        <Text
          numberOfLines={1}
          style={[
            styles.meta,
            {
              color: isHero
                ? 'rgba(255, 255, 255, 0.85)'
                : tokens.textSecondary,
            },
          ]}
        >
          {metaLine}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 8,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    alignItems: 'center',
  },
  title: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 14.5,
    lineHeight: 19,
    letterSpacing: -0.2,
  },
  meta: {
    fontFamily: PRIMITIVES.fonts.viMedium,
    fontSize: 11,
    marginTop: 2,
  },
});
