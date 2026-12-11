import {
  DrlGroup,
  KconActivity,
  MascotId,
} from '../types/kcon';
import {
  computeTotalDrlScore,
  formatCountdown,
  formatTimeHM,
  getVnParts,
  getWidgetEligibleActivities,
  pad2,
  REFERENCE_NOW_ISO,
} from '../utils/dateAndSchedule';

export type WidgetMascotKey =
  | 'dino-lavender-study'
  | 'dino-urgent'
  | 'dino-teal-wave'
  | 'dino-orange-trophy'
  | 'dino-yellow-alert'
  | 'dino-celebrate'
  | 'dino-flex'
  | 'dino-fomo';

export function resolveWidgetMascotKey(
  activeMascot: MascotId,
  defaultKey: WidgetMascotKey,
): WidgetMascotKey {
  switch (activeMascot) {
    case 'orange':
      return 'dino-orange-trophy';
    case 'lavender':
      return 'dino-lavender-study';
    case 'teal':
      return 'dino-teal-wave';
    case 'yellow':
      return 'dino-yellow-alert';
    case 'urgent':
      return 'dino-urgent';
    case 'celebrate':
      return 'dino-celebrate';
    case 'flex':
      return 'dino-flex';
    case 'fomo':
      return 'dino-fomo';
    default:
      return defaultKey;
  }
}

export interface Slide1Row {
  activityId: string;
  shortTitle: string;
  timePill: string;
  drlGroupId: string;
  barColorToken: string;
}

export interface Slide1Data {
  headerTitle: string;
  headerStatusPill: string;
  rows: Slide1Row[];
  mascotKey: WidgetMascotKey;
}

export interface Slide2Pill {
  label: string;
  done: boolean;
}

export interface Slide2Data {
  countdownText: string;
  targetDeadlineIso: string | null;
  subText: string;
  drlPills: Slide2Pill[];
  activityId: string | null;
  mascotKey: WidgetMascotKey;
}

export interface Slide3Data {
  activityId: string | null;
  countdownText: string;
  drlTag: string;
  title: string;
  metaLine: string;
  conflictLabel: string;
  hasConflict: boolean;
  extraCountLabel: string | null;
  mascotKey: WidgetMascotKey;
}

export interface Slide4Data {
  kicker: string;
  activitiesCountText: string;
  scoreSubText: string;
  milestoneLabel: string;
  totalScore: number;
  mascotKey: WidgetMascotKey;
}

export interface Compact4x1Data {
  activityId: string | null;
  title: string;
  subtitle: string;
  countdownShort: string;
  mascotKey: WidgetMascotKey;
}

export interface Compact2x2Data {
  activityId: string | null;
  countdownLong: string;
  title: string;
  drlTag: string;
  mascotKey: WidgetMascotKey;
}

export interface R4WidgetBundle {
  updatedAt: string;
  slide1: Slide1Data;
  slide2: Slide2Data;
  slide3: Slide3Data;
  slide4: Slide4Data;
  compact4x1: Compact4x1Data;
  compact2x2: Compact2x2Data;
  compact4x1Cards: Compact4x1Data[];
  compact2x2Cards: Compact2x2Data[];
}

export function getSpotlightActivity(
  activities: KconActivity[],
  drlGroups: DrlGroup[],
  nowInput: string = REFERENCE_NOW_ISO,
): KconActivity | null {
  const eligible = getWidgetEligibleActivities(activities, drlGroups, nowInput);
  const suggested = eligible.filter((a) => a.userStatus === 'suggested');
  return suggested[0] || eligible[0] || null;
}

export function buildSlide2DrlPills(drlGroups: DrlGroup[]): Slide2Pill[] {
  const missing = drlGroups.filter((g) => !g.done);
  const done = drlGroups.filter((g) => g.done);
  const pills: Slide2Pill[] = [];

  for (const g of missing) {
    if (pills.length < 3) {
      pills.push({ label: `${g.shortName} ${g.score}/${g.max}`, done: false });
    }
  }

  if (pills.length < 3 && done.length > 0) {
    const slotsLeft = 3 - pills.length;
    if (done.length <= slotsLeft) {
      for (const g of done) {
        pills.push({ label: `${g.shortName} ✓`, done: true });
      }
    } else if (slotsLeft === 1) {
      pills.push({ label: `+${done.length} nhóm đủ ✓`, done: true });
    } else {
      pills.push({ label: `${done[0].shortName} ✓`, done: true });
      pills.push({ label: `+${done.length - 1} nhóm đủ ✓`, done: true });
    }
  }

  return pills.slice(0, 3);
}

export function buildR4WidgetBundle(params: {
  activities: KconActivity[];
  drlGroups: DrlGroup[];
  baseCompletedCount: number;
  activeMascot?: MascotId;
  nowIso?: string;
}): R4WidgetBundle {
  const nowIso = params.nowIso || REFERENCE_NOW_ISO;
  const activeMascot = params.activeMascot || 'auto';
  const eligible = getWidgetEligibleActivities(params.activities, params.drlGroups, nowIso);
  const spotlight = getSpotlightActivity(params.activities, params.drlGroups, nowIso);
  const missingCount = params.drlGroups.filter((g) => !g.done).length;

  // Slide 1: Warm Hairline Next 3 (strictly max 3 rows, zero M1-M5, zero reminder text)
  const top3 = eligible.slice(0, 3);
  const slide1: Slide1Data = {
    headerTitle:
      top3.length > 0
        ? `⚡ Kèo hôm nay · ${top3.length} gợi ý`
        : 'Hôm nay · 0 hoạt động',
    headerStatusPill: missingCount > 0 ? `Thiếu ${missingCount} nhóm ĐRL` : 'Đủ các nhóm ĐRL ✓',
    rows: top3.map((act, idx) => {
      const grp = params.drlGroups.find((g) => g.id === act.drlGroupId);
      const cd = formatCountdown(act.regDeadlineAt, nowIso);
      const vp = getVnParts(act.eventStartAt);
      const timePill =
        idx === 0 && cd.urgent
          ? `🔥 ${cd.short}`
          : `${vp.dayLabel} ${formatTimeHM(act.eventStartAt)}`;
      return {
        activityId: act.id,
        shortTitle: act.shortTitle,
        timePill,
        drlGroupId: act.drlGroupId,
        barColorToken: grp?.color || 'var(--coral)',
      };
    }),
    mascotKey: resolveWidgetMascotKey(activeMascot, 'dino-lavender-study'),
  };

  // Slide 2: Gradient Countdown + Named DRL Pills
  const cd2 = spotlight
    ? formatCountdown(spotlight.regDeadlineAt, nowIso)
    : { long: 'Hoàn tất ✓', short: 'Đủ ✓', expired: false, urgent: false };
  const grp2 = spotlight
    ? params.drlGroups.find((g) => g.id === spotlight.drlGroupId)
    : null;
  const slide2: Slide2Data = {
    countdownText: cd2.long,
    targetDeadlineIso: spotlight?.regDeadlineAt || null,
    subText:
      spotlight && grp2
        ? `${spotlight.shortTitle} · Bù +${spotlight.drlPoints}đ ${grp2.shortName}`
        : 'ĐRL kỳ này đã an toàn tuyệt đối',
    drlPills: buildSlide2DrlPills(params.drlGroups),
    activityId: spotlight?.id || null,
    mascotKey: resolveWidgetMascotKey(activeMascot, 'dino-urgent'),
  };

  // Slide 3: Editorial Spotlight
  let slide3: Slide3Data;
  if (!spotlight) {
    slide3 = {
      activityId: null,
      countdownText: 'Sẵn sàng',
      drlTag: 'Tiến độ ĐRL',
      title: 'Tất cả cơ hội đã được xử lý',
      metaLine: 'Chạm để xem bộ lọc hoặc lịch đã chốt',
      conflictLabel: 'Mở App để lọc lại',
      hasConflict: false,
      extraCountLabel: null,
      mascotKey: resolveWidgetMascotKey(activeMascot, 'dino-teal-wave'),
    };
  } else {
    const grp3 = params.drlGroups.find((g) => g.id === spotlight.drlGroupId);
    const cd3 = formatCountdown(spotlight.regDeadlineAt, nowIso);
    const sp = getVnParts(spotlight.eventStartAt);
    const extraCount = Math.max(0, eligible.length - 1);
    slide3 = {
      activityId: spotlight.id,
      countdownText: cd3.long,
      drlTag: `${grp3?.shortName || 'ĐRL'} · +${spotlight.drlPoints}đ`,
      title: spotlight.shortTitle,
      metaLine: `${sp.dayLabel}, ${pad2(sp.day)}/${pad2(sp.month)} · ${formatTimeHM(spotlight.eventStartAt)} · ${spotlight.location}`,
      conflictLabel: spotlight.hasConflict ? '⚠ Trùng giờ học' : '✓ Trống lịch · Chốt ngay',
      hasConflict: spotlight.hasConflict,
      extraCountLabel: extraCount > 0 ? `+${extraCount} kèo khác` : null,
      mascotKey: resolveWidgetMascotKey(activeMascot, 'dino-teal-wave'),
    };
  }

  // Slide 4: Personal Achievement
  const savedCount = params.activities.filter((a) => a.userStatus === 'saved').length;
  const totalActs = params.baseCompletedCount + savedCount;
  const totalScore = computeTotalDrlScore(params.drlGroups);
  const milestoneLabel =
    totalScore >= 90 ? 'Xuất sắc +' : totalScore >= 80 ? 'Mốc Xuất sắc' : 'Mốc Tốt';
  const slide4: Slide4Data = {
    kicker: '🏆 HÀNH TRÌNH · FLEX NHẸ',
    activitiesCountText: `${totalActs} hoạt động`,
    scoreSubText: `${totalScore} / 100đ ĐRL dự kiến`,
    milestoneLabel,
    totalScore,
    mascotKey: resolveWidgetMascotKey(activeMascot, 'dino-orange-trophy'),
  };

  // Compact 4x1 & 2x2
  const compact4x1: Compact4x1Data = spotlight
    ? (() => {
        const sp = getVnParts(spotlight.eventStartAt);
        const cd = formatCountdown(spotlight.regDeadlineAt, nowIso);
        return {
          activityId: spotlight.id,
          title: spotlight.shortTitle,
          subtitle: `${sp.dayLabel} ${formatTimeHM(spotlight.eventStartAt)} · ${spotlight.location} · +${spotlight.drlPoints}đ`,
          countdownShort: `🔥 ${cd.short}`,
          mascotKey: resolveWidgetMascotKey(activeMascot, 'dino-yellow-alert'),
        };
      })()
    : {
        activityId: null,
        title: 'Hết kèo gấp · Chill thôi',
        subtitle: 'ĐRL đã sẵn sàng cho kỳ này',
        countdownShort: 'Mở App',
        mascotKey: resolveWidgetMascotKey(activeMascot, 'dino-yellow-alert'),
      };

  const compact2x2: Compact2x2Data = spotlight
    ? (() => {
        const grp = params.drlGroups.find((g) => g.id === spotlight.drlGroupId);
        const cd = formatCountdown(spotlight.regDeadlineAt, nowIso);
        return {
          activityId: spotlight.id,
          countdownLong: cd.long,
          title: spotlight.shortTitle,
          drlTag: `${spotlight.hasConflict ? '⚠ Trùng' : '✓ Trống'} · +${spotlight.drlPoints}đ ${grp?.shortName || ''}`.trim(),
          mascotKey: resolveWidgetMascotKey(activeMascot, 'dino-celebrate'),
        };
      })()
    : {
        activityId: null,
        countdownLong: 'Hoàn tất ✓',
        title: 'ĐRL đã sẵn sàng',
        drlTag: `${totalScore}/100đ ĐRL`,
        mascotKey: resolveWidgetMascotKey(activeMascot, 'dino-celebrate'),
      };

  const compact4x1Cards: Compact4x1Data[] = [
    compact4x1,
    ...eligible.slice(1, 3).map((act, idx) => {
      const sp = getVnParts(act.eventStartAt);
      const cd = formatCountdown(act.regDeadlineAt, nowIso);
      const grp = params.drlGroups.find((g) => g.id === act.drlGroupId);
      return {
        activityId: act.id,
        title: act.shortTitle,
        subtitle: `${grp?.shortName || 'ĐRL'} · ${sp.dayLabel} ${formatTimeHM(act.eventStartAt)} · +${act.drlPoints}đ`,
        countdownShort: cd.short,
        mascotKey: resolveWidgetMascotKey(
          activeMascot,
          idx === 0 ? 'dino-teal-wave' : 'dino-lavender-study',
        ),
      };
    }),
    {
      activityId: null,
      title: `🎯 ĐRL: ${totalScore}/100đ (${milestoneLabel})`,
      subtitle:
        missingCount > 0
          ? `Thiếu ${missingCount} nhóm · KCON đang lọc kèo bù`
          : 'Đủ 5/5 nhóm ĐRL · Flex nhẹ thôi!',
      countdownShort: `${totalScore}đ`,
      mascotKey: resolveWidgetMascotKey(activeMascot, 'dino-celebrate'),
    },
  ];

  const compact2x2Cards: Compact2x2Data[] = [
    compact2x2,
    {
      activityId: null,
      countdownLong: `${totalScore}/100đ`,
      title:
        missingCount > 0
          ? `Thiếu ${missingCount} nhóm · Gợi ý bù`
          : 'Đủ 5/5 nhóm ĐRL ✓',
      drlTag: `${totalActs} hoạt động · ${milestoneLabel}`,
      mascotKey: resolveWidgetMascotKey(activeMascot, 'dino-flex'),
    },
    ...(eligible[1]
      ? [
          (() => {
            const act2 = eligible[1];
            const grp2b = params.drlGroups.find((g) => g.id === act2.drlGroupId);
            const cd2b = formatCountdown(act2.regDeadlineAt, nowIso);
            return {
              activityId: act2.id,
              countdownLong: cd2b.long,
              title: act2.shortTitle,
              drlTag: `${grp2b?.shortName || 'ĐRL'} · +${act2.drlPoints}đ`,
              mascotKey: resolveWidgetMascotKey(activeMascot, 'dino-urgent'),
            };
          })(),
        ]
      : []),
    {
      activityId: slide1.rows[0]?.activityId || null,
      countdownLong: `${top3.length} kèo`,
      title: slide1.rows[0]?.shortTitle || 'Lịch tuần KCON',
      drlTag: slide1.rows[0]?.timePill || 'Mở App xem lịch',
      mascotKey: resolveWidgetMascotKey(activeMascot, 'dino-orange-trophy'),
    },
  ];

  return {
    updatedAt: nowIso,
    slide1,
    slide2,
    slide3,
    slide4,
    compact4x1,
    compact2x2,
    compact4x1Cards,
    compact2x2Cards,
  };
}
