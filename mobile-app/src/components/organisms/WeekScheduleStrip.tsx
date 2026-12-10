import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Calendar } from 'lucide-react-native';
import { PRIMITIVES, THEMES } from '../../theme/tokens';
import { buildCombinedDayData, getActiveWeekRange } from '../../utils/dateAndSchedule';
import { useKconStore } from '../../store/kconStore';
import { GlassCard } from '../atoms';
import { WeekDayPill } from '../molecules';

export function WeekScheduleStrip() {
  const themeId = useKconStore((s) => s.ui.theme);
  const referenceNow = useKconStore((s) => s.referenceNow);
  const weekOffset = useKconStore((s) => s.filters.weekOffset);
  const selectedDayIdx = useKconStore((s) => s.filters.selectedDayIdx);
  const personalEvents = useKconStore((s) => s.personalEvents);
  const activities = useKconStore((s) => s.activities);
  const drlGroups = useKconStore((s) => s.drlGroups);
  const selectDay = useKconStore((s) => s.selectDay);
  const openSheet = useKconStore((s) => s.openSheet);
  const tokens = THEMES[themeId];

  const weekRange = getActiveWeekRange(referenceNow, weekOffset);
  const combinedDays = buildCombinedDayData(
    weekRange.days,
    personalEvents,
    activities,
    drlGroups,
  );
  const safeIdx = Math.max(0, Math.min(6, selectedDayIdx));
  const selDay = combinedDays[safeIdx];

  return (
    <GlassCard>
      <View style={styles.header}>
        <View style={styles.titleWrap}>
          <Calendar size={14} color={tokens.textPrimary} />
          <Text style={[styles.title, { color: tokens.textPrimary }]}>
            Lịch tuần Google Calendar &amp; KCON
          </Text>
        </View>
        <Text style={[styles.legend, { color: tokens.textSecondary }]}>
          Học ·{' '}
          <Text style={{ color: tokens.drlCompleted, fontFamily: PRIMITIVES.fonts.viSemiBold }}>
            KCON
          </Text>
        </Text>
      </View>

      <View style={styles.strip}>
        {combinedDays.map((d, idx) => (
          <WeekDayPill
            key={d.idx}
            label={d.label}
            dateNum={d.dateNum}
            active={idx === safeIdx}
            hasPersonal={d.personal.length > 0}
            hasKcon={d.kcon.length > 0}
            onPress={() => selectDay(idx)}
          />
        ))}
      </View>

      <View style={styles.dayList}>
        {selDay.personal.map((p) => (
          <View
            key={p.id}
            style={[
              styles.slot,
              {
                backgroundColor: tokens.isDark
                  ? 'rgba(255,255,255,0.06)'
                  : 'rgba(255,255,255,0.58)',
                borderColor: tokens.isDark
                  ? 'rgba(255,255,255,0.1)'
                  : 'rgba(255,255,255,0.8)',
              },
            ]}
          >
            <View style={styles.slotCopy}>
              <Text
                numberOfLines={1}
                style={[styles.slotTitle, { color: tokens.textPrimary }]}
              >
                {p.title}
              </Text>
              <Text style={[styles.slotSub, { color: tokens.textSecondary }]}>
                {p.source === 'google' ? 'Google Calendar' : 'Lịch học UEH'}
              </Text>
            </View>
            <View
              style={[
                styles.timePill,
                {
                  borderColor: tokens.widgetPillBorder,
                  backgroundColor: tokens.isDark
                    ? 'rgba(255,255,255,0.05)'
                    : 'rgba(255,255,255,0.55)',
                },
              ]}
            >
              <Text style={[styles.timeText, { color: tokens.widgetPillInk }]}>
                {p.timeRange}
              </Text>
            </View>
          </View>
        ))}

        {selDay.kcon.map((k, idx) => (
          <Pressable
            key={`${k.activityId}-${k.kind}-${idx}`}
            onPress={() => openSheet('detail', k.activityId)}
            style={[
              styles.slot,
              {
                backgroundColor: k.hasConflict
                  ? tokens.scheduleConflictSoft
                  : tokens.isDark
                    ? 'rgba(242, 108, 56, 0.14)'
                    : 'rgba(255, 240, 232, 0.82)',
                borderColor: k.hasConflict
                  ? 'rgba(229, 147, 10, 0.45)'
                  : 'rgba(242, 108, 56, 0.35)',
              },
            ]}
          >
            <View style={styles.slotCopy}>
              <Text
                numberOfLines={1}
                style={[styles.slotTitle, { color: tokens.textPrimary }]}
              >
                [{k.kindLabel}] {k.title}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.slotSub, { color: tokens.textSecondary }]}
              >
                {k.sub}
                {k.hasConflict ? ` · Trùng: ${k.conflictSummary}` : ''}
              </Text>
            </View>
            <View
              style={[
                styles.timePill,
                {
                  borderColor: tokens.widgetPillBorder,
                  backgroundColor: tokens.isDark
                    ? 'rgba(255,255,255,0.05)'
                    : 'rgba(255,255,255,0.65)',
                },
              ]}
            >
              <Text style={[styles.timeText, { color: tokens.widgetPillInk }]}>
                {k.timeText}
              </Text>
            </View>
          </Pressable>
        ))}

        {selDay.personal.length === 0 && selDay.kcon.length === 0 ? (
          <Text style={[styles.emptyDay, { color: tokens.textSecondary }]}>
            Trống lịch cả ngày — sẵn sàng chốt kèo KCON
          </Text>
        ) : null}
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 9,
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 13,
  },
  legend: {
    fontFamily: PRIMITIVES.fonts.viRegular,
    fontSize: 10.5,
  },
  strip: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 10,
  },
  dayList: {
    gap: 6,
  },
  slot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  slotCopy: {
    flex: 1,
    minWidth: 0,
  },
  slotTitle: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 11.5,
  },
  slotSub: {
    fontFamily: PRIMITIVES.fonts.viRegular,
    fontSize: 10.5,
    marginTop: 1,
  },
  timePill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
  },
  timeText: {
    fontFamily: PRIMITIVES.fonts.numSemiBold,
    fontSize: 10.5,
  },
  emptyDay: {
    fontFamily: PRIMITIVES.fonts.viRegular,
    fontSize: 11.5,
    textAlign: 'center',
    paddingVertical: 8,
  },
});
