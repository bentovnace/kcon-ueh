import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Check } from 'lucide-react-native';
import { PRIMITIVES, THEMES } from '../../theme/tokens';
import { useKconStore } from '../../store/kconStore';
import { GlassCard, MascotAssetName, MascotImage, PillButton } from '../atoms';
import { DrlProgressTile } from '../molecules';

export function DrlRadialSummary() {
  const themeId = useKconStore((s) => s.ui.theme);
  const activeMascot = useKconStore((s) => s.ui.activeMascot);
  const drlGroups = useKconStore((s) => s.drlGroups);
  const totalScore = useKconStore((s) => s.totalDrlScore);
  const includeCompletedDrl = useKconStore((s) => s.filters.includeCompletedDrl);
  const updateDrlScore = useKconStore((s) => s.updateDrlScore);
  const toggleIncludeCompletedDrl = useKconStore(
    (s) => s.toggleIncludeCompletedDrl,
  );
  const tokens = THEMES[themeId];

  const missingGroups = drlGroups.filter((g) => !g.done);
  const completedGroups = drlGroups.filter((g) => g.done);

  const radius = 33;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - totalScore / 100);

  const mascotName: MascotAssetName = (() => {
    if (activeMascot !== 'auto') {
      const map: Record<string, MascotAssetName> = {
        orange: 'dino-orange-trophy',
        lavender: 'dino-lavender-study',
        teal: 'dino-teal-wave',
        yellow: 'dino-yellow-alert',
        urgent: 'dino-urgent',
        celebrate: 'dino-celebrate',
        flex: 'dino-flex',
        fomo: 'dino-fomo',
      };
      return map[activeMascot] || 'dino-orange-trophy';
    }
    if (missingGroups.length === 0 || totalScore >= 95) return 'dino-celebrate';
    if (totalScore >= 80) return 'dino-flex';
    return 'dino-orange-trophy';
  })();

  return (
    <GlassCard>
      <View style={styles.topRow}>
        <View style={styles.ringWrap}>
          <Svg width={80} height={80} viewBox="0 0 80 80">
            <Circle
              cx={40}
              cy={40}
              r={radius}
              fill="none"
              stroke={tokens.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.08)'}
              strokeWidth={6.5}
            />
            <Circle
              cx={40}
              cy={40}
              r={radius}
              fill="none"
              stroke={tokens.brand}
              strokeWidth={6.5}
              strokeLinecap="round"
              strokeDasharray={`${circumference.toFixed(1)}`}
              strokeDashoffset={`${dashOffset.toFixed(1)}`}
              rotation={-90}
              origin="40, 40"
            />
          </Svg>
          <View style={styles.ringCenter}>
            <Text style={[styles.ringNum, { color: tokens.textPrimary }]}>
              {totalScore}
            </Text>
            <Text style={[styles.ringSub, { color: tokens.textSecondary }]}>
              / 100đ
            </Text>
          </View>
        </View>

        <View style={styles.copy}>
          <Text style={[styles.heading, { color: tokens.textPrimary }]}>
            Tiến độ 5 nhóm ĐRL (DRS)
          </Text>
          <Text style={[styles.sub, { color: tokens.textSecondary }]}>
            {missingGroups.length > 0
              ? `Còn thiếu ${missingGroups.length} nhóm để đạt trần tối đa`
              : 'Đã đủ 5/5 nhóm ĐRL kỳ này'}
          </Text>
        </View>

        <MascotImage name={mascotName} size={58} />
      </View>

      {missingGroups.length > 0 ? (
        <View style={styles.missingGrid}>
          {missingGroups.map((grp) => (
            <DrlProgressTile
              key={grp.id}
              group={grp}
              onStep={(delta) => void updateDrlScore(grp.id, grp.score + delta)}
              onCap={() => void updateDrlScore(grp.id, grp.max)}
            />
          ))}
        </View>
      ) : null}

      {completedGroups.length > 0 ? (
        <View style={[styles.doneStrip, { borderTopColor: tokens.line }]}>
          {completedGroups.map((grp) => (
            <View
              key={grp.id}
              style={[
                styles.doneRow,
                {
                  backgroundColor: 'rgba(22, 163, 97, 0.08)',
                  borderColor: 'rgba(22, 163, 97, 0.18)',
                },
              ]}
            >
              <View style={styles.doneLeft}>
                <Check size={12} color={tokens.drlCompleted} />
                <Text
                  numberOfLines={1}
                  style={[styles.doneName, { color: tokens.textPrimary }]}
                >
                  {grp.name}{' '}
                  <Text style={{ color: tokens.drlCompleted }}>
                    ({grp.score}/{grp.max})
                  </Text>
                </Text>
              </View>
              <View style={styles.stepBtns}>
                <Pressable
                  onPress={() => void updateDrlScore(grp.id, grp.score - 1)}
                  style={[
                    styles.miniBtn,
                    { backgroundColor: tokens.surfaceCard, borderColor: tokens.line },
                  ]}
                >
                  <Text style={[styles.miniBtnTxt, { color: tokens.textPrimary }]}>
                    −1
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => void updateDrlScore(grp.id, grp.score + 1)}
                  style={[
                    styles.miniBtn,
                    { backgroundColor: tokens.surfaceCard, borderColor: tokens.line },
                  ]}
                >
                  <Text style={[styles.miniBtnTxt, { color: tokens.textPrimary }]}>
                    +1
                  </Text>
                </Pressable>
              </View>
            </View>
          ))}

          <View
            style={[
              styles.capBanner,
              { backgroundColor: tokens.drlCompletedSoft },
            ]}
          >
            <Text style={[styles.capText, { color: tokens.textPrimary }]}>
              <Text style={{ fontFamily: PRIMITIVES.fonts.viBold }}>
                Đã đủ điểm:{' '}
              </Text>
              {completedGroups.map((g) => g.shortName).join(', ')} —{' '}
              {includeCompletedDrl
                ? 'Đang hiện lại'
                : 'Đã ngưng gợi ý tự động'}
              .
            </Text>
            <PillButton
              label={includeCompletedDrl ? 'Đang hiện đủ ĐRL' : 'Hiện mục đủ ĐRL'}
              compact
              variant={includeCompletedDrl ? 'active' : 'default'}
              onPress={toggleIncludeCompletedDrl}
            />
          </View>
        </View>
      ) : null}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  ringWrap: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringNum: {
    fontFamily: PRIMITIVES.fonts.numExtraBold,
    fontSize: 21,
    lineHeight: 23,
    fontVariant: ['tabular-nums'],
  },
  ringSub: {
    fontFamily: PRIMITIVES.fonts.numSemiBold,
    fontSize: 10,
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  heading: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 14,
    letterSpacing: -0.2,
  },
  sub: {
    fontFamily: PRIMITIVES.fonts.viRegular,
    fontSize: 11.5,
    lineHeight: 16,
  },
  missingGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  doneStrip: {
    borderTopWidth: 1,
    paddingTop: 9,
    gap: 6,
  },
  doneRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 13,
    borderWidth: 1,
  },
  doneLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  doneName: {
    fontFamily: PRIMITIVES.fonts.viSemiBold,
    fontSize: 11.5,
    flex: 1,
  },
  stepBtns: {
    flexDirection: 'row',
    gap: 4,
  },
  miniBtn: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
  },
  miniBtnTxt: {
    fontFamily: PRIMITIVES.fonts.numBold,
    fontSize: 10,
  },
  capBanner: {
    marginTop: 3,
    padding: 9,
    borderRadius: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  capText: {
    flex: 1,
    minWidth: 170,
    fontFamily: PRIMITIVES.fonts.viRegular,
    fontSize: 11,
    lineHeight: 15,
  },
});
