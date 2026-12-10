import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PRIMITIVES, THEMES } from '../../theme/tokens';
import { DrlGroup } from '../../types/kcon';
import { useKconStore } from '../../store/kconStore';
import { DrlBadge } from '../atoms';

export interface DrlProgressTileProps {
  group: DrlGroup;
  onStep: (delta: number) => void;
  onCap: () => void;
}

export function DrlProgressTile({ group, onStep, onCap }: DrlProgressTileProps) {
  const themeId = useKconStore((s) => s.ui.theme);
  const tokens = THEMES[themeId];
  const pct = Math.min(100, Math.round((group.score / group.max) * 100));
  const missing = Math.max(0, group.max - group.score);

  return (
    <View
      style={[
        styles.tile,
        {
          backgroundColor: tokens.isDark
            ? 'rgba(255,255,255,0.06)'
            : 'rgba(255,255,255,0.62)',
          borderColor: tokens.isDark
            ? 'rgba(255,255,255,0.12)'
            : 'rgba(255,255,255,0.85)',
        },
      ]}
    >
      <View style={styles.head}>
        <Text style={[styles.score, { color: tokens.textPrimary }]}>
          {group.score}
          <Text style={[styles.scoreMax, { color: tokens.textSecondary }]}>
            /{group.max}đ
          </Text>
        </Text>
        <DrlBadge
          label={group.done ? 'Đủ ✓' : `Thiếu ${missing}đ`}
          variant={group.done ? 'free' : 'brand'}
        />
      </View>

      <Text numberOfLines={2} style={[styles.name, { color: tokens.textPrimary }]}>
        {group.name}
      </Text>

      <View
        style={[
          styles.track,
          {
            backgroundColor: tokens.isDark
              ? 'rgba(255,255,255,0.12)'
              : 'rgba(15,23,42,0.08)',
          },
        ]}
      >
        <View
          style={[
            styles.fill,
            {
              width: `${pct}%`,
              backgroundColor: group.done ? tokens.drlCompleted : tokens.brand,
            },
          ]}
        />
      </View>

      <View style={styles.stepRow}>
        <Pressable
          onPress={() => onStep(-1)}
          style={[
            styles.stepBtn,
            { backgroundColor: tokens.surfaceCard, borderColor: tokens.line },
          ]}
        >
          <Text style={[styles.stepTxt, { color: tokens.textPrimary }]}>−1</Text>
        </Pressable>
        <Pressable
          onPress={() => onStep(1)}
          style={[
            styles.stepBtn,
            { backgroundColor: tokens.surfaceCard, borderColor: tokens.line },
          ]}
        >
          <Text style={[styles.stepTxt, { color: tokens.textPrimary }]}>+1</Text>
        </Pressable>
        <Pressable
          onPress={onCap}
          style={[
            styles.stepBtn,
            { backgroundColor: tokens.surfaceCard, borderColor: tokens.line },
          ]}
        >
          <Text style={[styles.stepTxt, { color: tokens.brand }]}>Đạt trần</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minWidth: 145,
    borderWidth: 1,
    borderRadius: 18,
    padding: 11,
    gap: 6,
  },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 4,
  },
  score: {
    fontFamily: PRIMITIVES.fonts.numExtraBold,
    fontSize: 17,
    letterSpacing: -0.3,
    fontVariant: ['tabular-nums'],
  },
  scoreMax: {
    fontFamily: PRIMITIVES.fonts.numSemiBold,
    fontSize: 11,
  },
  name: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 11.5,
    lineHeight: 15,
    minHeight: 30,
  },
  track: {
    height: 5,
    borderRadius: 999,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
  stepRow: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 2,
  },
  stepBtn: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  stepTxt: {
    fontFamily: PRIMITIVES.fonts.numBold,
    fontSize: 10,
  },
});
