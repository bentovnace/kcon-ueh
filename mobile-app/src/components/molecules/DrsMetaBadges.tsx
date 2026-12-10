import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Leaf } from 'lucide-react-native';
import { PRIMITIVES, THEMES } from '../../theme/tokens';
import { KconActivity } from '../../types/kcon';
import { useKconStore } from '../../store/kconStore';
import { DrlBadge } from '../atoms';

export interface DrsMetaBadgesProps {
  activity: Pick<
    KconActivity,
    'activityCode' | 'drsStatus' | 'drsCriteriaCodes' | 'greenCampusCodes'
  >;
  isHero?: boolean;
  maxCriteria?: number;
}

export function DrsMetaBadges({
  activity,
  isHero = false,
  maxCriteria = 3,
}: DrsMetaBadgesProps) {
  const themeId = useKconStore((s) => s.ui.theme);
  const tokens = THEMES[themeId];
  const criteria = (activity.drsCriteriaCodes || []).slice(0, maxCriteria);
  const green = activity.greenCampusCodes || [];

  if (!activity.activityCode && !activity.drsStatus && criteria.length === 0 && green.length === 0) {
    return null;
  }

  return (
    <View style={styles.wrap}>
      {activity.activityCode ? (
        <View
          style={[
            styles.codePill,
            {
              backgroundColor: isHero ? 'rgba(255,255,255,0.18)' : tokens.surfaceSubtle,
              borderColor: isHero ? 'rgba(255,255,255,0.3)' : tokens.line,
            },
          ]}
        >
          <Text
            numberOfLines={1}
            style={[styles.codeText, { color: isHero ? '#ffffff' : tokens.textSecondary }]}
          >
            {activity.activityCode}
          </Text>
        </View>
      ) : null}

      <View style={styles.row}>
        {activity.drsStatus ? (
          <DrlBadge label={activity.drsStatus} variant={isHero ? 'hero' : 'teal'} />
        ) : null}
        {criteria.map((c) => (
          <DrlBadge key={`c-${c}`} label={`ĐRL ${c}`} variant={isHero ? 'hero' : 'doneDrl'} />
        ))}
        {green.map((g) => (
          <DrlBadge
            key={`g-${g}`}
            label={`Green ${g}`}
            variant={isHero ? 'hero' : 'free'}
            icon={<Leaf size={10} color={isHero ? '#ffffff' : tokens.drlCompleted} />}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 6,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    alignItems: 'center',
  },
  codePill: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    maxWidth: '100%',
  },
  codeText: {
    fontFamily: PRIMITIVES.fonts.numSemiBold,
    fontSize: 9.5,
    letterSpacing: 0.2,
  },
});
