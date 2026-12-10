import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Camera, Globe, MessageCircle, Phone } from 'lucide-react-native';
import { PRIMITIVES, resolveDrlColor, THEMES } from '../../theme/tokens';
import { buildR4WidgetBundle } from '../../widgets/widgetDataProvider';
import { useKconStore } from '../../store/kconStore';
import { CountdownText, DrlBadge, MascotImage, PillButton } from '../atoms';

const SLIDE_LABELS = [
  '1 · Lịch 3 HĐ',
  '2 · Đếm ngược & ĐRL',
  '3 · Kèo nổi bật',
  '4 · Thành tích cá nhân',
];

export function AutoSlidingWidgetPreview() {
  const themeId = useKconStore((s) => s.ui.theme);
  const activeMascot = useKconStore((s) => s.ui.activeMascot);
  const curSlide = useKconStore((s) => s.ui.curSlide);
  const autoPlay = useKconStore((s) => s.ui.autoPlay);
  const activities = useKconStore((s) => s.activities);
  const drlGroups = useKconStore((s) => s.drlGroups);
  const baseCompletedCount = useKconStore((s) => s.baseCompletedCount);
  const referenceNow = useKconStore((s) => s.referenceNow);

  const goSlide = useKconStore((s) => s.goSlide);
  const toggleAutoPlay = useKconStore((s) => s.toggleAutoPlay);
  const openSheet = useKconStore((s) => s.openSheet);
  const tokens = THEMES[themeId];

  useEffect(() => {
    if (!autoPlay) return;
    const timer = setInterval(() => {
      goSlide((useKconStore.getState().ui.curSlide + 1) % 4);
    }, 3800);
    return () => clearInterval(timer);
  }, [autoPlay, goSlide]);

  const bundle = buildR4WidgetBundle({
    activities,
    drlGroups,
    baseCompletedCount,
    activeMascot,
    nowIso: referenceNow,
  });

  const renderActiveSlide = () => {
    if (curSlide === 0) {
      const { slide1 } = bundle;
      return (
        <Pressable
          onPress={() =>
            openSheet('week', slide1.rows[0]?.activityId || null)
          }
          style={[
            styles.widgetCard,
            { backgroundColor: tokens.surfaceTonalWidget, padding: 14 },
          ]}
        >
          <View style={styles.s1Head}>
            <Text style={[styles.s1Title, { color: tokens.widgetPillInk }]}>
              {slide1.headerTitle}
            </Text>
            <View
              style={[
                styles.s1Pill,
                { borderColor: tokens.widgetPillBorder },
              ]}
            >
              <Text style={[styles.s1PillTxt, { color: tokens.widgetPillInk }]}>
                {slide1.headerStatusPill}
              </Text>
            </View>
          </View>

          <View style={styles.s1Rows}>
            {slide1.rows.length > 0 ? (
              slide1.rows.map((row, idx) => (
                <Pressable
                  key={row.activityId}
                  onPress={() => openSheet('detail', row.activityId)}
                  style={[
                    styles.s1Row,
                    idx < slide1.rows.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: tokens.widgetLine,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.vBar,
                      {
                        backgroundColor: resolveDrlColor(
                          row.barColorToken,
                          row.drlGroupId,
                        ),
                      },
                    ]}
                  />
                  <Text
                    numberOfLines={1}
                    style={[styles.s1RowName, { color: tokens.textPrimary }]}
                  >
                    {row.shortTitle}
                  </Text>
                  <View
                    style={[
                      styles.s1TimePill,
                      { borderColor: tokens.widgetPillBorder },
                    ]}
                  >
                    <Text
                      style={[
                        styles.s1TimeTxt,
                        { color: tokens.widgetPillInk },
                      ]}
                    >
                      {row.timePill}
                    </Text>
                  </View>
                </Pressable>
              ))
            ) : (
              <View style={styles.s1Row}>
                <View
                  style={[styles.vBar, { backgroundColor: tokens.drlCompleted }]}
                />
                <Text style={[styles.s1RowName, { color: tokens.textPrimary }]}>
                  Không có kèo phù hợp hôm nay
                </Text>
              </View>
            )}
          </View>

          <MascotImage
            name={slide1.mascotKey}
            size={76}
            style={styles.dinoPeek}
          />
        </Pressable>
      );
    }

    if (curSlide === 1) {
      const { slide2 } = bundle;
      return (
        <Pressable onPress={() => openSheet('drl', slide2.activityId)}>
          <LinearGradient
            colors={[tokens.brandGrad[0], tokens.brandGrad[1]]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.widgetCard, { padding: 14 }]}
          >
            <View style={styles.s2Top}>
              <CountdownText value={slide2.countdownText} size={26} />
              <Text numberOfLines={1} style={styles.s2Sub}>
                {slide2.subText}
              </Text>
            </View>

            <View style={styles.s2Pills}>
              {slide2.drlPills.map((p) => (
                <View
                  key={p.label}
                  style={[
                    styles.s2Pill,
                    p.done
                      ? { backgroundColor: '#ffffff', borderColor: '#ffffff' }
                      : {
                          backgroundColor: 'rgba(255,255,255,0.16)',
                          borderColor: 'rgba(255,255,255,0.45)',
                        },
                  ]}
                >
                  <Text
                    style={[
                      styles.s2PillTxt,
                      { color: p.done ? tokens.brand : '#ffffff' },
                    ]}
                  >
                    {p.label}
                  </Text>
                </View>
              ))}
            </View>

            <MascotImage
              name={slide2.mascotKey}
              size={108}
              style={styles.dinoGrad}
            />
          </LinearGradient>
        </Pressable>
      );
    }

    if (curSlide === 2) {
      const { slide3 } = bundle;
      return (
        <Pressable onPress={() => openSheet('detail', slide3.activityId)}>
          <LinearGradient
            colors={[tokens.spotlightGrad[0], tokens.spotlightGrad[1]]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.widgetCard, { padding: 15 }]}
          >
            <View style={styles.s3Badges}>
              <DrlBadge label={slide3.countdownText} variant="teal" />
              <View
                style={[
                  styles.s1TimePill,
                  { borderColor: tokens.widgetPillBorder },
                ]}
              >
                <Text
                  style={[
                    styles.s1TimeTxt,
                    { color: tokens.isDark ? '#e2e8f0' : '#1e293b' },
                  ]}
                >
                  {slide3.drlTag}
                </Text>
              </View>
            </View>

            <View style={styles.s3Mid}>
              <Text
                numberOfLines={2}
                style={[
                  styles.s3Title,
                  { color: tokens.isDark ? '#f3f4f8' : '#16242a' },
                ]}
              >
                {slide3.title}
              </Text>
              <Text
                numberOfLines={1}
                style={[
                  styles.s3Meta,
                  { color: tokens.isDark ? '#cbd5e1' : '#475569' },
                ]}
              >
                {slide3.metaLine}
              </Text>
            </View>

            <View style={styles.s3Badges}>
              <View
                style={[
                  styles.s1TimePill,
                  { borderColor: tokens.widgetPillBorder },
                ]}
              >
                <Text
                  style={[
                    styles.s1TimeTxt,
                    { color: tokens.isDark ? '#e2e8f0' : '#1e293b' },
                  ]}
                >
                  {slide3.conflictLabel}
                </Text>
              </View>
              {slide3.extraCountLabel ? (
                <View
                  style={[
                    styles.s1TimePill,
                    { borderColor: tokens.widgetPillBorder },
                  ]}
                >
                  <Text
                    style={[
                      styles.s1TimeTxt,
                      { color: tokens.isDark ? '#e2e8f0' : '#1e293b' },
                    ]}
                  >
                    {slide3.extraCountLabel}
                  </Text>
                </View>
              ) : null}
            </View>

            <MascotImage
              name={slide3.mascotKey}
              size={108}
              style={styles.dinoSpot}
            />
          </LinearGradient>
        </Pressable>
      );
    }

    const { slide4 } = bundle;
    return (
      <Pressable onPress={() => openSheet('drl')}>
        <LinearGradient
          colors={[tokens.achieveGrad[0], tokens.achieveGrad[1], tokens.achieveGrad[2]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.widgetCard, { padding: 15 }]}
        >
          <View style={styles.s4Top}>
            <Text style={styles.s4Kicker}>{slide4.kicker}</Text>
            <CountdownText value={slide4.activitiesCountText} size={25} />
            <Text style={styles.s4Sub}>{slide4.scoreSubText}</Text>
          </View>

          <View style={styles.s4BarWrap}>
            <View style={styles.s4BarBg}>
              <View
                style={[styles.s4BarFill, { width: `${slide4.totalScore}%` }]}
              />
            </View>
            <View style={styles.s4Labels}>
              <Text style={styles.s4LblTxt}>{slide4.milestoneLabel}</Text>
              <Text style={styles.s4LblTxt}>{slide4.totalScore}%</Text>
            </View>
          </View>

          <MascotImage
            name={slide4.mascotKey}
            size={108}
            style={styles.dinoGrad}
          />
        </LinearGradient>
      </Pressable>
    );
  };

  return (
    <View
      style={[
        styles.heroBox,
        { backgroundColor: tokens.surfaceCard, borderColor: tokens.line },
      ]}
    >
      <View style={styles.heroHeader}>
        <Text style={[styles.heroTitle, { color: tokens.textPrimary }]}>
          Widget Chính · Auto-Sliding 4 Mặt Trượt
        </Text>
        <DrlBadge label="4×2 Android · AdapterViewFlipper" variant="brand" />
      </View>

      <Text style={[styles.heroCopy, { color: tokens.textSecondary }]}>
        Tự động trượt qua đủ 4 mặt nội dung theo thiết kế R4. Chạm vào bất kỳ mặt nào để mở Quick-View theo Tab.
      </Text>

      <View style={styles.pillsRow}>
        {SLIDE_LABELS.map((lbl, idx) => (
          <PillButton
            key={lbl}
            label={lbl}
            compact
            variant={curSlide === idx ? 'primary' : 'default'}
            onPress={() => goSlide(idx)}
          />
        ))}
        <PillButton
          label={autoPlay ? 'Tạm dừng' : 'Chạy trượt'}
          compact
          variant="soft"
          onPress={toggleAutoPlay}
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
        style={styles.phoneStage}
      >
        <View style={styles.stBar}>
          <Text style={[styles.stText, { color: tokens.textPrimary }]}>14:45</Text>
          <Text style={[styles.stText, { color: tokens.textPrimary }]}>
            5G · 92%
          </Text>
        </View>

        <View style={styles.viewport}>
          {renderActiveSlide()}
          <View style={styles.dotsBar}>
            {[0, 1, 2, 3].map((i) => (
              <Pressable
                key={i}
                onPress={() => goSlide(i)}
                style={[
                  styles.cDot,
                  curSlide === i && styles.cDotActive,
                ]}
              />
            ))}
          </View>
        </View>

        <View style={styles.dock}>
          {[Phone, MessageCircle, Globe, Camera].map((IconComp, idx) => (
            <View
              key={idx}
              style={[
                styles.dockIcon,
                {
                  backgroundColor: tokens.isDark
                    ? 'rgba(255,255,255,0.12)'
                    : 'rgba(255,255,255,0.74)',
                },
              ]}
            >
              <IconComp size={14} color={tokens.textPrimary} />
            </View>
          ))}
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  heroBox: {
    borderWidth: 1,
    borderRadius: 26,
    padding: 16,
    gap: 10,
  },
  heroHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  heroTitle: {
    fontFamily: PRIMITIVES.fonts.viExtraBold,
    fontSize: 16,
    letterSpacing: -0.3,
  },
  heroCopy: {
    fontFamily: PRIMITIVES.fonts.viRegular,
    fontSize: 12,
    lineHeight: 17.5,
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  phoneStage: {
    borderRadius: 24,
    paddingTop: 28,
    paddingBottom: 14,
    paddingHorizontal: 14,
    alignItems: 'center',
    gap: 12,
    position: 'relative',
  },
  stBar: {
    position: 'absolute',
    top: 8,
    left: 18,
    right: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stText: {
    fontFamily: PRIMITIVES.fonts.numBold,
    fontSize: 11,
    opacity: 0.72,
  },
  viewport: {
    width: '100%',
    maxWidth: 338,
    position: 'relative',
  },
  widgetCard: {
    width: '100%',
    height: 168,
    borderRadius: 26,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'space-between',
  },
  s1Head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 2,
  },
  s1Title: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 12,
  },
  s1Pill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  s1PillTxt: {
    fontFamily: PRIMITIVES.fonts.numSemiBold,
    fontSize: 10,
  },
  s1Rows: {
    paddingRight: 48,
    zIndex: 2,
  },
  s1Row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
  },
  vBar: {
    width: 4.5,
    height: 18,
    borderRadius: 99,
  },
  s1RowName: {
    flex: 1,
    fontFamily: PRIMITIVES.fonts.viSemiBold,
    fontSize: 12.5,
  },
  s1TimePill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  s1TimeTxt: {
    fontFamily: PRIMITIVES.fonts.numSemiBold,
    fontSize: 10,
  },
  dinoPeek: {
    position: 'absolute',
    right: -10,
    bottom: -12,
    zIndex: 1,
  },
  s2Top: {
    maxWidth: '68%',
    zIndex: 2,
  },
  s2Sub: {
    fontFamily: PRIMITIVES.fonts.viMedium,
    fontSize: 12,
    color: '#ffffff',
    opacity: 0.94,
    marginTop: 2,
  },
  s2Pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    maxWidth: '75%',
    marginBottom: 14,
    zIndex: 2,
  },
  s2Pill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
  },
  s2PillTxt: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 10,
  },
  dinoGrad: {
    position: 'absolute',
    right: 0,
    bottom: -2,
    zIndex: 1,
  },
  s3Badges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    zIndex: 2,
    marginBottom: 4,
  },
  s3Mid: {
    maxWidth: '68%',
    zIndex: 2,
  },
  s3Title: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 15.5,
    lineHeight: 19,
  },
  s3Meta: {
    fontFamily: PRIMITIVES.fonts.viMedium,
    fontSize: 11.5,
    marginTop: 3,
  },
  dinoSpot: {
    position: 'absolute',
    right: -8,
    bottom: -10,
    zIndex: 1,
  },
  s4Top: {
    maxWidth: '66%',
    zIndex: 2,
  },
  s4Kicker: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 10,
    color: 'rgba(255,255,255,0.86)',
    letterSpacing: 0.5,
  },
  s4Sub: {
    fontFamily: PRIMITIVES.fonts.viRegular,
    fontSize: 11.5,
    color: 'rgba(255,255,255,0.92)',
    marginTop: 2,
  },
  s4BarWrap: {
    maxWidth: '64%',
    marginBottom: 14,
    zIndex: 2,
  },
  s4BarBg: {
    height: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.24)',
    overflow: 'hidden',
  },
  s4BarFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#ffd166',
  },
  s4Labels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  s4LblTxt: {
    fontFamily: PRIMITIVES.fonts.viSemiBold,
    fontSize: 10,
    color: '#ffffff',
  },
  dotsBar: {
    position: 'absolute',
    bottom: 7,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 5,
    backgroundColor: 'rgba(20,18,16,0.26)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    zIndex: 10,
  },
  cDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.48)',
  },
  cDotActive: {
    width: 16,
    backgroundColor: '#ffffff',
  },
  dock: {
    flexDirection: 'row',
    gap: 16,
  },
  dockIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
