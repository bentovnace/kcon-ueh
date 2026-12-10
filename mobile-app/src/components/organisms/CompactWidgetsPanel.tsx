import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PRIMITIVES, THEMES } from '../../theme/tokens';
import { buildR4WidgetBundle } from '../../widgets/widgetDataProvider';
import { useKconStore } from '../../store/kconStore';
import { CountdownText, DrlBadge, MascotImage, PillButton } from '../atoms';

export function CompactWidgetsPanel() {
  const themeId = useKconStore((s) => s.ui.theme);
  const activeMascot = useKconStore((s) => s.ui.activeMascot);
  const activities = useKconStore((s) => s.activities);
  const drlGroups = useKconStore((s) => s.drlGroups);
  const baseCompletedCount = useKconStore((s) => s.baseCompletedCount);
  const referenceNow = useKconStore((s) => s.referenceNow);
  const openSheet = useKconStore((s) => s.openSheet);
  const tokens = THEMES[themeId];

  const { compact4x1, compact2x2 } = buildR4WidgetBundle({
    activities,
    drlGroups,
    baseCompletedCount,
    activeMascot,
    nowIso: referenceNow,
  });

  return (
    <View
      style={[
        styles.shell,
        { backgroundColor: tokens.surfaceCard, borderColor: tokens.line },
      ]}
    >
      <View style={styles.head}>
        <View style={styles.headCopy}>
          <View style={styles.headTitleRow}>
            <Text style={[styles.title, { color: tokens.textPrimary }]}>
              Bộ đôi Siêu Gọn
            </Text>
            <DrlBadge label="4×1 & 2×2" variant="brand" />
          </View>
          <Text style={[styles.sub, { color: tokens.textSecondary }]}>
            Phối Rồng Vàng Nắng &amp; Rồng Xanh đeo kính — chạm để mở Quick-View.
          </Text>
        </View>
        <PillButton
          label="Đã lưu ↗"
          compact
          variant="soft"
          onPress={() => openSheet('saved')}
        />
      </View>

      <LinearGradient
        colors={[
          tokens.wallpaperGrad[0],
          tokens.wallpaperGrad[1],
          tokens.wallpaperGrad[2],
        ]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.stage}
      >
        {/* 4x1 Pill */}
        <Pressable
          onPress={() => openSheet('detail', compact4x1.activityId)}
          style={[
            styles.w4x1,
            { backgroundColor: tokens.surfaceTonalWidget },
          ]}
        >
          <MascotImage
            name={compact4x1.mascotKey}
            size={56}
            style={styles.w4x1Dino}
          />
          <View style={styles.w4x1Txt}>
            <Text
              numberOfLines={1}
              style={[styles.w4x1Title, { color: tokens.textPrimary }]}
            >
              {compact4x1.title}
            </Text>
            <Text
              numberOfLines={1}
              style={[styles.w4x1Sub, { color: tokens.textSecondary }]}
            >
              {compact4x1.subtitle}
            </Text>
          </View>
          <View
            style={[
              styles.timePill,
              { borderColor: tokens.widgetPillBorder },
            ]}
          >
            <Text style={[styles.timeTxt, { color: tokens.widgetPillInk }]}>
              {compact4x1.countdownShort}
            </Text>
          </View>
        </Pressable>

        {/* 2x2 Mini Tile + Quick-View Summary */}
        <View style={styles.pairRow}>
          <Pressable onPress={() => openSheet('detail', compact2x2.activityId)}>
            <LinearGradient
              colors={[tokens.compact2x2Grad[0], tokens.compact2x2Grad[1]]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.w2x2}
            >
              <View>
                <CountdownText value={compact2x2.countdownLong} size={22} />
                <Text numberOfLines={2} style={styles.w2x2Name}>
                  {compact2x2.title}
                </Text>
              </View>
              <View style={styles.w2x2Tag}>
                <Text style={styles.w2x2TagTxt}>{compact2x2.drlTag}</Text>
              </View>
              <MascotImage
                name={compact2x2.mascotKey}
                size={76}
                style={styles.w2x2Dino}
              />
            </LinearGradient>
          </Pressable>

          <View style={styles.bullets}>
            <Text style={[styles.bulletsTitle, { color: tokens.textPrimary }]}>
              Chạm vào là mở ngay:
            </Text>
            <Text style={[styles.bulletLine, { color: tokens.textPrimary }]}>
              • Tab Chi tiết kèo
            </Text>
            <Text style={[styles.bulletLine, { color: tokens.textPrimary }]}>
              • Tab Lịch tuần
            </Text>
            <Text style={[styles.bulletLine, { color: tokens.textPrimary }]}>
              • Tab Tiến độ ĐRL
            </Text>
            <Text style={[styles.bulletLine, { color: tokens.textPrimary }]}>
              • Tab Đã lưu (+/-)
            </Text>
          </View>
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    borderWidth: 1,
    borderRadius: 26,
    padding: 16,
    gap: 12,
  },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  headCopy: {
    flex: 1,
    gap: 3,
  },
  headTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 15,
  },
  sub: {
    fontFamily: PRIMITIVES.fonts.viRegular,
    fontSize: 12,
  },
  stage: {
    borderRadius: 22,
    padding: 14,
    gap: 12,
  },
  w4x1: {
    height: 64,
    borderRadius: 999,
    paddingLeft: 62,
    paddingRight: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    position: 'relative',
    overflow: 'hidden',
  },
  w4x1Dino: {
    position: 'absolute',
    left: -2,
    bottom: -8,
  },
  w4x1Txt: {
    flex: 1,
    minWidth: 0,
  },
  w4x1Title: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 13,
  },
  w4x1Sub: {
    fontFamily: PRIMITIVES.fonts.viMedium,
    fontSize: 11,
  },
  timePill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  timeTxt: {
    fontFamily: PRIMITIVES.fonts.numSemiBold,
    fontSize: 10.5,
  },
  pairRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  w2x2: {
    width: 150,
    height: 150,
    borderRadius: 26,
    padding: 13,
    justifyContent: 'space-between',
    position: 'relative',
    overflow: 'hidden',
  },
  w2x2Name: {
    fontFamily: PRIMITIVES.fonts.viSemiBold,
    fontSize: 12,
    color: '#ffffff',
    marginTop: 5,
    lineHeight: 15,
  },
  w2x2Tag: {
    backgroundColor: 'rgba(255,255,255,0.24)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    alignSelf: 'flex-start',
    zIndex: 2,
  },
  w2x2TagTxt: {
    fontFamily: PRIMITIVES.fonts.viSemiBold,
    fontSize: 10,
    color: '#ffffff',
  },
  w2x2Dino: {
    position: 'absolute',
    right: -8,
    bottom: -10,
    zIndex: 1,
  },
  bullets: {
    flex: 1,
    gap: 3,
  },
  bulletsTitle: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 12,
    marginBottom: 2,
  },
  bulletLine: {
    fontFamily: PRIMITIVES.fonts.viRegular,
    fontSize: 11.5,
    opacity: 0.84,
  },
});
