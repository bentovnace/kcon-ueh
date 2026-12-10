import React from 'react';
import {
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { X } from 'lucide-react-native';
import { PRIMITIVES, THEMES } from '../../theme/tokens';
import { SheetTab } from '../../types/kcon';
import {
  buildCombinedDayData,
  formatCountdown,
  formatEventRange,
  formatTimeHM,
  getActiveWeekRange,
  isValidHttpUrl,
  stripLeadingEmoji,
} from '../../utils/dateAndSchedule';
import { getSpotlightActivity } from '../../widgets/widgetDataProvider';
import { useKconStore } from '../../store/kconStore';
import { DrlBadge, MascotImage, PillButton } from '../atoms';
import { DrsMetaBadges } from '../molecules';

export function QuickViewBottomSheet() {
  const themeId = useKconStore((s) => s.ui.theme);
  const sheetOpen = useKconStore((s) => s.ui.sheetOpen);
  const sheetTab = useKconStore((s) => s.ui.sheetTab);
  const sheetActivityId = useKconStore((s) => s.ui.sheetActivityId);
  const sheetDayIdx = useKconStore((s) => s.ui.sheetDayIdx);
  const activities = useKconStore((s) => s.activities);
  const drlGroups = useKconStore((s) => s.drlGroups);
  const personalEvents = useKconStore((s) => s.personalEvents);
  const totalDrlScore = useKconStore((s) => s.totalDrlScore);
  const referenceNow = useKconStore((s) => s.referenceNow);

  const closeSheet = useKconStore((s) => s.closeSheet);
  const setSheetTab = useKconStore((s) => s.setSheetTab);
  const setSheetDayIdx = useKconStore((s) => s.setSheetDayIdx);
  const openSheet = useKconStore((s) => s.openSheet);
  const commitActivity = useKconStore((s) => s.commitActivity);
  const skipActivity = useKconStore((s) => s.skipActivity);
  const restoreActivity = useKconStore((s) => s.restoreActivity);
  const registerActivity = useKconStore((s) => s.registerActivity);
  const tokens = THEMES[themeId];

  const titles: Record<SheetTab, string> = {
    detail: 'Hoạt động KQM',
    week: 'Lịch tuần này',
    drl: 'Tiến độ rèn luyện',
    saved: 'Đã lưu & bỏ qua',
  };

  const spotlight = getSpotlightActivity(activities, drlGroups, referenceNow);
  const selectedAct =
    activities.find((a) => a.id === sheetActivityId) || spotlight || activities[0];

  const renderDetailTab = () => {
    if (!selectedAct) {
      return (
        <Text style={[styles.emptyCopy, { color: tokens.textSecondary }]}>
          Chưa có hoạt động nào.
        </Text>
      );
    }

    const grp =
      drlGroups.find((g) => g.id === selectedAct.drlGroupId) || drlGroups[0];
    const cd = formatCountdown(selectedAct.regDeadlineAt, referenceNow);

    return (
      <View style={styles.detailWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.switcherRow}
        >
          {activities.map((a) => {
            const active = a.id === selectedAct.id;
            return (
              <Pressable
                key={a.id}
                onPress={() => openSheet('detail', a.id)}
                style={[
                  styles.glassPill,
                  {
                    backgroundColor: active
                      ? tokens.textPrimary
                      : tokens.surfaceGlass,
                    borderColor: active ? tokens.textPrimary : tokens.borderGlass,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.glassPillText,
                    { color: active ? tokens.surfaceCard : tokens.textPrimary },
                  ]}
                >
                  {a.shortTitle}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.metaRow}>
          <DrlBadge label={cd.long} variant="teal" />
          <DrlBadge label={`${grp?.shortName || 'ĐRL'} · +${selectedAct.drlPoints}đ ĐRL`} variant="brand" />
          <DrlBadge
            label={selectedAct.conflictSummary}
            variant={selectedAct.hasConflict ? 'conflict' : 'free'}
          />
        </View>

        <Text style={[styles.dTitle, { color: tokens.textPrimary }]}>
          {selectedAct.title}
        </Text>
        <Text style={[styles.dPosted, { color: tokens.textSecondary }]}>
          {selectedAct.organizer} · {selectedAct.topic}
        </Text>
        {selectedAct.semester || selectedAct.unitCode ? (
          <Text style={[styles.dPosted, { color: tokens.textSecondary }]}>
            {[selectedAct.semester, selectedAct.unitCode].filter(Boolean).join(' · ')}
          </Text>
        ) : null}
        <DrsMetaBadges activity={selectedAct} maxCriteria={6} />
        <Text style={[styles.dDesc, { color: tokens.textPrimary }]}>
          {selectedAct.description}
        </Text>

        <View
          style={[
            styles.benefitGlass,
            {
              backgroundColor: tokens.surfaceGlass,
              borderColor: tokens.borderGlass,
            },
          ]}
        >
          <Text style={[styles.benefitText, { color: tokens.textPrimary }]}>
            {stripLeadingEmoji(selectedAct.benefits)}
          </Text>
        </View>

        <View style={[styles.infoSplit, { borderColor: tokens.line }]}>
          <View style={styles.infoCol}>
            <Text style={[styles.infoLabel, { color: tokens.textSecondary }]}>
              Thời gian ({selectedAct.durationMinutes}p)
            </Text>
            <Text style={[styles.infoValue, { color: tokens.textPrimary }]}>
              {formatEventRange(selectedAct.eventStartAt, selectedAct.eventEndAt)}
            </Text>
          </View>
          <View style={styles.infoCol}>
            <Text style={[styles.infoLabel, { color: tokens.textSecondary }]}>
              Địa điểm
            </Text>
            <Text style={[styles.infoValue, { color: tokens.textPrimary }]}>
              {selectedAct.location}
            </Text>
          </View>
        </View>

        <View style={styles.actionsRow}>
          <Pressable
            onPress={() => void skipActivity(selectedAct.id)}
            style={[
              styles.skipCircle,
              {
                backgroundColor: tokens.surfaceGlass,
                borderColor: tokens.borderGlass,
              },
            ]}
          >
            <Text style={[styles.skipText, { color: tokens.textSecondary }]}>
              −
            </Text>
          </Pressable>
          <PillButton
            label={selectedAct.userStatus === 'saved' ? '✓ Đã lưu lịch' : '+ Lưu lịch'}
            variant={selectedAct.userStatus === 'saved' ? 'success' : 'default'}
            style={styles.flexOne}
            onPress={() =>
              void (selectedAct.userStatus === 'saved'
                ? restoreActivity(selectedAct.id)
                : commitActivity(selectedAct.id))
            }
          />
          <PillButton
            label={selectedAct.registeredClicked ? 'Đã mở ĐK ↗' : 'Đăng ký ↗'}
            variant="primary"
            style={styles.flexReg}
            onPress={async () => {
              const url = await registerActivity(selectedAct.id);
              if (url && isValidHttpUrl(url)) {
                try {
                  await Linking.openURL(url);
                } catch {
                  // toast shown
                }
              }
            }}
          />
        </View>
      </View>
    );
  };

  const renderWeekTab = () => {
    const weekRange = getActiveWeekRange(referenceNow, 0);
    const combinedDays = buildCombinedDayData(
      weekRange.days,
      personalEvents,
      activities,
      drlGroups,
    );
    const safeDay = Math.max(0, Math.min(6, sheetDayIdx));
    const day = combinedDays[safeDay];

    const timelineItems = [
      ...day.personal.map((p) => ({
        timeMs: p.timeMs,
        time: p.timeRange.split('–')[0] || p.timeRange,
        title: p.title,
        isKcon: false,
        activityId: null as string | null,
      })),
      ...day.kcon.map((k) => ({
        timeMs: k.timeMs,
        time: k.kind === 'open' ? k.timeText : k.timeText.split('–')[0] || k.timeText,
        title:
          k.kind === 'open'
            ? `Hạn mở đơn ${k.title} (KCON)`
            : `${k.title} · ${k.sub}`,
        isKcon: true,
        activityId: k.activityId,
      })),
    ].sort((a, b) => a.timeMs - b.timeMs);

    return (
      <View style={styles.weekWrap}>
        <View style={styles.wkStrip}>
          {weekRange.days.map((d, idx) => {
            const active = idx === safeDay;
            return (
              <Pressable
                key={d.idx}
                onPress={() => setSheetDayIdx(idx)}
                style={[
                  styles.wkDay,
                  {
                    backgroundColor: active
                      ? tokens.isDark
                        ? '#ffffff'
                        : '#17181c'
                      : tokens.surfaceGlass,
                    borderColor: active ? 'transparent' : tokens.borderGlass,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.wkLabel,
                    {
                      color: active
                        ? tokens.isDark
                          ? '#555'
                          : 'rgba(255,255,255,0.8)'
                        : tokens.textSecondary,
                    },
                  ]}
                >
                  {d.label}
                </Text>
                <Text
                  style={[
                    styles.wkNum,
                    {
                      color: active
                        ? tokens.isDark
                          ? '#111'
                          : '#ffffff'
                        : tokens.textPrimary,
                    },
                  ]}
                >
                  {d.dateNum}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.tlRail}>
          {timelineItems.length > 0 ? (
            timelineItems.map((it, idx) => (
              <Pressable
                key={`${it.time}-${idx}`}
                onPress={() => {
                  if (it.activityId) openSheet('detail', it.activityId);
                }}
                style={[styles.tlNode, { borderBottomColor: tokens.line }]}
              >
                <View
                  style={[
                    styles.tlDot,
                    {
                      backgroundColor: it.isKcon
                        ? tokens.brand
                        : tokens.textSecondary,
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.tlTime,
                    { color: it.isKcon ? tokens.brand : tokens.textSecondary },
                  ]}
                >
                  {it.time}
                </Text>
                <Text style={[styles.tlTitle, { color: tokens.textPrimary }]}>
                  {it.title}
                </Text>
              </Pressable>
            ))
          ) : (
            <Text style={[styles.emptyCopy, { color: tokens.textSecondary }]}>
              Trống lịch cả ngày — sẵn sàng săn kèo KCON!
            </Text>
          )}
        </View>
      </View>
    );
  };

  const renderDrlTab = () => {
    const missing = drlGroups.filter((g) => !g.done);
    const completed = drlGroups.filter((g) => g.done);
    const radius = 38;
    const circ = 2 * Math.PI * radius;
    const dashOffset = circ * (1 - totalDrlScore / 100);

    return (
      <View style={styles.drlWrap}>
        <View style={styles.drlHero}>
          <View style={styles.ringWrap}>
            <Svg width={92} height={92} viewBox="0 0 92 92">
              <Circle
                cx={46}
                cy={46}
                r={radius}
                fill="none"
                stroke={tokens.isDark ? 'rgba(255,255,255,0.14)' : 'rgba(31,27,24,0.1)'}
                strokeWidth={7}
              />
              <Circle
                cx={46}
                cy={46}
                r={radius}
                fill="none"
                stroke={tokens.brand}
                strokeWidth={7}
                strokeLinecap="round"
                strokeDasharray={`${circ.toFixed(1)}`}
                strokeDashoffset={`${dashOffset.toFixed(1)}`}
                rotation={-90}
                origin="46, 46"
              />
            </Svg>
            <View style={styles.ringCenter}>
              <Text style={[styles.ringNum, { color: tokens.textPrimary }]}>
                {totalDrlScore}
              </Text>
              <Text style={[styles.ringSub, { color: tokens.textSecondary }]}>
                / 100đ
              </Text>
            </View>
          </View>

          <View style={styles.drlHeroCopy}>
            <Text style={[styles.drlHeroTitle, { color: tokens.textPrimary }]}>
              {missing.length > 0
                ? `Còn thiếu ${missing.length} nhóm`
                : 'Đã đủ 5/5 nhóm ĐRL ✓'}
            </Text>
            <Text style={[styles.drlHeroSub, { color: tokens.textSecondary }]}>
              {missing.length > 0
                ? 'Hoàn thành thêm hoạt động ở các nhóm còn thiếu để đạt mức Xuất sắc.'
                : 'Xuất sắc! Bạn đã hoàn thành toàn bộ chỉ tiêu ĐRL kỳ này.'}
            </Text>
          </View>

          <MascotImage name="dino-orange-trophy" size={70} />
        </View>

        <View style={styles.missingGrid}>
          {missing.map((g) => (
            <View
              key={g.id}
              style={[
                styles.drlTile,
                {
                  backgroundColor: tokens.surfaceGlass,
                  borderColor: tokens.borderGlass,
                },
              ]}
            >
              <Text style={[styles.tileScore, { color: tokens.textPrimary }]}>
                {g.score}
                <Text style={{ fontSize: 11.5, color: tokens.textSecondary }}>
                  /{g.max}đ
                </Text>
              </Text>
              <Text style={[styles.tileName, { color: tokens.textPrimary }]}>
                {g.name}
              </Text>
              <View
                style={[styles.thinBar, { backgroundColor: tokens.line }]}
              >
                <View
                  style={[
                    styles.thinFill,
                    {
                      width: `${Math.round((g.score / g.max) * 100)}%`,
                      backgroundColor: tokens.brand,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.tileSmall, { color: tokens.brand }]}>
                Thiếu {g.max - g.score}đ
              </Text>
            </View>
          ))}
        </View>

        <View style={[styles.doneBlock, { borderTopColor: tokens.line }]}>
          <Text style={[styles.doneBlockLabel, { color: tokens.textSecondary }]}>
            Đã hoàn thành (tự động ngưng gợi ý)
          </Text>
          <View style={styles.donePills}>
            {completed.map((g) => (
              <DrlBadge
                key={g.id}
                label={`✓ ${g.name} (${g.score}/${g.max})`}
                variant="free"
              />
            ))}
          </View>
        </View>
      </View>
    );
  };

  const renderSavedTab = () => {
    const saved = activities.filter((a) => a.userStatus === 'saved');
    const skipped = activities.filter((a) => a.userStatus === 'skipped');

    return (
      <View style={styles.savedWrap}>
        <Text style={[styles.savedSectionLabel, { color: tokens.drlCompleted }]}>
          Đã chốt lịch ({saved.length})
        </Text>
        {saved.length > 0 ? (
          saved.map((e) => {
            const grp = drlGroups.find((g) => g.id === e.drlGroupId);
            return (
              <View
                key={e.id}
                style={[styles.savedRow, { borderBottomColor: tokens.line }]}
              >
                <View style={styles.savedInfo}>
                  <Text style={[styles.savedTitle, { color: tokens.textPrimary }]}>
                    {e.shortTitle}
                  </Text>
                  <Text style={[styles.savedSub, { color: tokens.textSecondary }]}>
                    {formatEventRange(e.eventStartAt, e.eventEndAt)} ·{' '}
                    {grp?.shortName || 'ĐRL'}
                  </Text>
                </View>
                <View style={styles.savedBtns}>
                  <PillButton
                    label="Mở Form"
                    compact
                    variant="primary"
                    onPress={() => void registerActivity(e.id)}
                  />
                  <PillButton
                    label="Hủy"
                    compact
                    onPress={() => void restoreActivity(e.id)}
                  />
                </View>
              </View>
            );
          })
        ) : (
          <Text style={[styles.emptyCopy, { color: tokens.textSecondary }]}>
            Chưa có hoạt động đã lưu.
          </Text>
        )}

        <Text
          style={[
            styles.savedSectionLabel,
            { color: tokens.textSecondary, marginTop: 12 },
          ]}
        >
          Đã bỏ qua ({skipped.length})
        </Text>
        {skipped.length > 0 ? (
          skipped.map((e) => {
            const grp = drlGroups.find((g) => g.id === e.drlGroupId);
            return (
              <View
                key={e.id}
                style={[styles.savedRow, { borderBottomColor: tokens.line }]}
              >
                <View style={styles.savedInfo}>
                  <Text style={[styles.savedTitle, { color: tokens.textPrimary }]}>
                    {e.shortTitle}
                  </Text>
                  <Text style={[styles.savedSub, { color: tokens.textSecondary }]}>
                    {formatEventRange(e.eventStartAt, e.eventEndAt)} ·{' '}
                    {grp?.shortName || 'ĐRL'}
                  </Text>
                </View>
                <PillButton
                  label="Hoàn tác"
                  compact
                  onPress={() => void restoreActivity(e.id)}
                />
              </View>
            );
          })
        ) : (
          <Text style={[styles.emptyCopy, { color: tokens.textSecondary }]}>
            Không có hoạt động bị bỏ qua.
          </Text>
        )}
      </View>
    );
  };

  return (
    <Modal
      visible={sheetOpen}
      transparent
      animationType="slide"
      onRequestClose={closeSheet}
    >
      <Pressable style={styles.backdrop} onPress={closeSheet}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[
            styles.sheet,
            {
              backgroundColor: tokens.surfaceGlassStrong,
              borderColor: tokens.borderGlass,
            },
          ]}
        >
          <View
            style={[
              styles.handle,
              {
                backgroundColor: tokens.isDark
                  ? 'rgba(255,255,255,0.24)'
                  : 'rgba(31,27,24,0.18)',
              },
            ]}
          />

          <View style={styles.sheetHeader}>
            <Text style={[styles.sheetHeading, { color: tokens.textPrimary }]}>
              {titles[sheetTab]}
            </Text>
            <Pressable
              onPress={closeSheet}
              accessibilityLabel="Đóng Quick-View"
              style={[
                styles.closeX,
                {
                  backgroundColor: tokens.surfaceGlass,
                  borderColor: tokens.borderGlass,
                },
              ]}
            >
              <X size={15} color={tokens.textPrimary} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.sheetBody}
            contentContainerStyle={styles.sheetBodyContent}
            showsVerticalScrollIndicator={false}
          >
            {sheetTab === 'detail' ? renderDetailTab() : null}
            {sheetTab === 'week' ? renderWeekTab() : null}
            {sheetTab === 'drl' ? renderDrlTab() : null}
            {sheetTab === 'saved' ? renderSavedTab() : null}
          </ScrollView>

          <View style={styles.dockWrap}>
            <View
              style={[
                styles.sheetTabs,
                {
                  backgroundColor: tokens.surfaceGlass,
                  borderColor: tokens.borderGlass,
                },
              ]}
            >
              {(
                [
                  { id: 'detail', label: 'Chi tiết' },
                  { id: 'week', label: 'Lịch tuần' },
                  { id: 'drl', label: 'ĐRL' },
                  { id: 'saved', label: 'Đã lưu' },
                ] as const
              ).map((t) => {
                const active = sheetTab === t.id;
                return (
                  <Pressable
                    key={t.id}
                    onPress={() => setSheetTab(t.id)}
                    style={[
                      styles.stab,
                      active && {
                        backgroundColor: tokens.isDark
                          ? 'rgba(255,255,255,0.18)'
                          : 'rgba(255,255,255,0.95)',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.stabText,
                        {
                          color: active ? tokens.textPrimary : tokens.textSecondary,
                          fontFamily: active
                            ? PRIMITIVES.fonts.viBold
                            : PRIMITIVES.fonts.viSemiBold,
                        },
                      ]}
                    >
                      {t.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 20, 28, 0.42)',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingBottom: 16,
  },
  sheet: {
    width: '100%',
    maxWidth: 404,
    maxHeight: '86%',
    borderRadius: 34,
    borderWidth: 1.2,
    overflow: 'hidden',
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 99,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 4,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  sheetHeading: {
    fontFamily: PRIMITIVES.fonts.viExtraBold,
    fontSize: 16,
    letterSpacing: -0.2,
  },
  closeX: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetBody: {
    paddingHorizontal: 20,
  },
  sheetBodyContent: {
    paddingBottom: 14,
  },
  dockWrap: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 14,
  },
  sheetTabs: {
    flexDirection: 'row',
    borderRadius: 999,
    borderWidth: 1,
    padding: 5,
    gap: 4,
  },
  stab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 999,
    alignItems: 'center',
  },
  stabText: {
    fontSize: 12,
  },
  detailWrap: {
    gap: 10,
  },
  switcherRow: {
    gap: 6,
    paddingBottom: 4,
  },
  glassPill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  glassPillText: {
    fontFamily: PRIMITIVES.fonts.viSemiBold,
    fontSize: 11,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  dTitle: {
    fontFamily: PRIMITIVES.fonts.viExtraBold,
    fontSize: 18,
    lineHeight: 23,
    letterSpacing: -0.3,
  },
  dPosted: {
    fontFamily: PRIMITIVES.fonts.viMedium,
    fontSize: 11.5,
  },
  dDesc: {
    fontFamily: PRIMITIVES.fonts.viRegular,
    fontSize: 13,
    lineHeight: 20,
    opacity: 0.86,
  },
  benefitGlass: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  benefitText: {
    fontFamily: PRIMITIVES.fonts.viSemiBold,
    fontSize: 12,
  },
  infoSplit: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 11,
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  infoCol: {
    flex: 1,
  },
  infoLabel: {
    fontFamily: PRIMITIVES.fonts.viSemiBold,
    fontSize: 10.5,
    marginBottom: 2,
  },
  infoValue: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 12.5,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    marginTop: 4,
  },
  skipCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    fontFamily: PRIMITIVES.fonts.numBold,
    fontSize: 18,
  },
  flexOne: { flex: 1 },
  flexReg: { flex: 1.2 },
  weekWrap: {
    gap: 12,
  },
  wkStrip: {
    flexDirection: 'row',
    gap: 5,
  },
  wkDay: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
  },
  wkLabel: {
    fontFamily: PRIMITIVES.fonts.viSemiBold,
    fontSize: 10.5,
  },
  wkNum: {
    fontFamily: PRIMITIVES.fonts.numBold,
    fontSize: 13.5,
    marginTop: 2,
  },
  tlRail: {
    paddingLeft: 14,
  },
  tlNode: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  tlDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  tlTime: {
    fontFamily: PRIMITIVES.fonts.numBold,
    fontSize: 12,
    minWidth: 46,
  },
  tlTitle: {
    flex: 1,
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 12.5,
  },
  drlWrap: {
    gap: 12,
  },
  drlHero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ringWrap: {
    width: 92,
    height: 92,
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
    fontSize: 23,
  },
  ringSub: {
    fontFamily: PRIMITIVES.fonts.numSemiBold,
    fontSize: 10,
  },
  drlHeroCopy: {
    flex: 1,
  },
  drlHeroTitle: {
    fontFamily: PRIMITIVES.fonts.viExtraBold,
    fontSize: 15.5,
  },
  drlHeroSub: {
    fontFamily: PRIMITIVES.fonts.viRegular,
    fontSize: 12,
    lineHeight: 16.5,
    marginTop: 3,
  },
  missingGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  drlTile: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    padding: 12,
    gap: 5,
  },
  tileScore: {
    fontFamily: PRIMITIVES.fonts.numExtraBold,
    fontSize: 18,
  },
  tileName: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 12,
  },
  thinBar: {
    height: 4.5,
    borderRadius: 99,
    overflow: 'hidden',
    marginTop: 3,
  },
  thinFill: {
    height: '100%',
    borderRadius: 99,
  },
  tileSmall: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 10.5,
    marginTop: 3,
  },
  doneBlock: {
    borderTopWidth: 1,
    paddingTop: 10,
    gap: 8,
  },
  doneBlockLabel: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 11,
  },
  donePills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  savedWrap: {
    gap: 6,
  },
  savedSectionLabel: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 11.5,
  },
  savedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  savedInfo: {
    flex: 1,
    minWidth: 0,
  },
  savedTitle: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 13,
  },
  savedSub: {
    fontFamily: PRIMITIVES.fonts.viRegular,
    fontSize: 11,
    marginTop: 2,
  },
  savedBtns: {
    flexDirection: 'row',
    gap: 6,
  },
  emptyCopy: {
    fontFamily: PRIMITIVES.fonts.viRegular,
    fontSize: 12,
    paddingVertical: 8,
  },
});
