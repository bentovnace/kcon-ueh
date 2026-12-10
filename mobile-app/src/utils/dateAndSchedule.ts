import {
  CombinedWeekDay,
  DrlGroup,
  KconActivity,
  KconCalendarEvent,
  PersonalEvent,
  WeekDayRange,
} from '../types/kcon';

export const REFERENCE_NOW_ISO = '2026-12-10T14:45:00+07:00';
export const GCAL_CALENDAR_NAME = 'KCON - Cơ hội KQM';
export const DAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function stripLeadingEmoji(text: string): string {
  return String(text || '').replace(/^[\u{1F300}-\u{1FAFF}\u2600-\u27BF\uFE0F]+\s*/u, '');
}

export function isValidHttpUrl(url: string): boolean {
  return /^https?:\/\/\S+$/i.test(String(url || '').trim());
}

export function getVnParts(dateInput: Date | string) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const vn = new Date(d.getTime() + 7 * 3600000);
  const jsDay = vn.getUTCDay();
  const monIdx = jsDay === 0 ? 6 : jsDay - 1;
  return {
    year: vn.getUTCFullYear(),
    month: vn.getUTCMonth() + 1,
    day: vn.getUTCDate(),
    hour: vn.getUTCHours(),
    minute: vn.getUTCMinutes(),
    monIdx,
    dayLabel: DAY_LABELS[monIdx],
  };
}

export function makeVnDate(
  year: number,
  month1: number,
  day: number,
  hour: number,
  minute: number,
): Date {
  return new Date(Date.UTC(year, month1 - 1, day, hour - 7, minute, 0, 0));
}

export function addMinutesIso(isoStr: string, minutes: number): string {
  const ms = new Date(isoStr).getTime();
  return new Date(ms + Number(minutes || 0) * 60000).toISOString();
}

export function formatTimeHM(iso: string): string {
  const p = getVnParts(iso);
  return `${pad2(p.hour)}:${pad2(p.minute)}`;
}

export function formatDateShort(iso: string): string {
  const p = getVnParts(iso);
  return `${p.dayLabel}, ${pad2(p.day)}/${pad2(p.month)}`;
}

export function formatEventRange(startIso: string, endIso: string): string {
  const s = getVnParts(startIso);
  const e = getVnParts(endIso);
  return `${s.dayLabel}, ${pad2(s.day)}/${pad2(s.month)} · ${pad2(s.hour)}:${pad2(s.minute)}–${pad2(e.hour)}:${pad2(e.minute)}`;
}

export function formatPublishedAgo(iso: string, nowInput?: Date | string): string {
  const ref = nowInput ? new Date(nowInput) : new Date(REFERENCE_NOW_ISO);
  const diffMs = ref.getTime() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return formatDateShort(iso);
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `Đăng ${Math.max(1, mins)} phút trước`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Đăng ${hrs} giờ trước`;
  const days = Math.floor(hrs / 24);
  return `Đăng ${days} ngày trước`;
}

export interface CountdownFormatted {
  long: string;
  short: string;
  expired: boolean;
  urgent: boolean;
}

export function formatCountdown(
  regDeadlineAt: string,
  nowInput?: Date | string,
): CountdownFormatted {
  const ref = nowInput ? new Date(nowInput) : new Date(REFERENCE_NOW_ISO);
  const diffMs = new Date(regDeadlineAt).getTime() - ref.getTime();
  if (Number.isNaN(diffMs) || diffMs <= 0) {
    return { long: 'Đã đóng đơn', short: 'Hết hạn', expired: true, urgent: false };
  }
  if (diffMs < 86400000) {
    const hrs = Math.floor(diffMs / 3600000);
    const mins = Math.floor((diffMs % 3600000) / 60000);
    return {
      long: `${pad2(hrs)}h ${pad2(mins)}m`,
      short: `${hrs}h${pad2(mins)}`,
      expired: false,
      urgent: true,
    };
  }
  const days = Math.floor(diffMs / 86400000);
  return {
    long: `Còn ${days} ngày`,
    short: `Còn ${days}n`,
    expired: false,
    urgent: false,
  };
}

export function getActiveWeekRange(
  nowInput: Date | string = REFERENCE_NOW_ISO,
  weekOffset = 0,
): { start: Date; end: Date; days: WeekDayRange[] } {
  const now = nowInput instanceof Date ? nowInput : new Date(nowInput);
  const p = getVnParts(now);
  const monday = makeVnDate(p.year, p.month, p.day - p.monIdx + weekOffset * 7, 0, 0);
  const sundayEnd = new Date(monday.getTime() + 7 * 86400000 - 1);
  const days: WeekDayRange[] = [];
  for (let i = 0; i < 7; i++) {
    const dStart = new Date(monday.getTime() + i * 86400000);
    const dp = getVnParts(dStart);
    days.push({
      idx: i,
      label: DAY_LABELS[i],
      dateNum: pad2(dp.day),
      monthNum: pad2(dp.month),
      fullDate: `${pad2(dp.day)}/${pad2(dp.month)}`,
      startMs: dStart.getTime(),
      endMs: dStart.getTime() + 86400000 - 1,
    });
  }
  return { start: monday, end: sundayEnd, days };
}

export function computeConflictsForActivities(
  activities: KconActivity[],
  personalEvents: PersonalEvent[],
): KconActivity[] {
  return activities.map((act) => {
    const aStart = new Date(act.eventStartAt).getTime();
    const aEnd = new Date(act.eventEndAt).getTime();
    let conflictHit: PersonalEvent | null = null;
    let overlapMinutes = 0;

    for (const pe of personalEvents) {
      const pStart = new Date(pe.startAt).getTime();
      const pEnd = new Date(pe.endAt).getTime();
      if (aStart < pEnd && pStart < aEnd) {
        const ov = Math.round((Math.min(aEnd, pEnd) - Math.max(aStart, pStart)) / 60000);
        if (!conflictHit) {
          conflictHit = pe;
          overlapMinutes = ov;
        }
      }
    }

    if (conflictHit) {
      return {
        ...act,
        hasConflict: true,
        conflictSummary: `Trùng ${Math.max(1, overlapMinutes)}p: ${conflictHit.title}`,
      };
    }
    return {
      ...act,
      hasConflict: false,
      conflictSummary: 'Trống lịch học',
    };
  });
}

export function computeTotalDrlScore(drlGroups: DrlGroup[]): number {
  const sum = drlGroups.reduce((acc, g) => acc + Number(g.score || 0), 0);
  return Math.min(100, sum);
}

export function isActivityDrlAllowed(
  activity: KconActivity,
  drlGroups: DrlGroup[],
  includeCompletedDrl = false,
): boolean {
  const grp = drlGroups.find((g) => g.id === activity.drlGroupId);
  if (!grp) return true;
  if (!grp.done) return true;
  if (grp.overrideSuggest) return true;
  return includeCompletedDrl;
}

export function isActivityEligibleForWidget(
  activity: KconActivity,
  drlGroups: DrlGroup[],
): boolean {
  if (activity.userStatus === 'skipped') return false;
  if (activity.hasConflict) return false;
  const grp = drlGroups.find((g) => g.id === activity.drlGroupId);
  if (grp && grp.done && !grp.overrideSuggest) return false;
  return true;
}

export function getWidgetEligibleActivities(
  activities: KconActivity[],
  drlGroups: DrlGroup[],
  nowInput: Date | string = REFERENCE_NOW_ISO,
): KconActivity[] {
  const nowMs = new Date(nowInput).getTime();
  return activities
    .filter((act) => isActivityEligibleForWidget(act, drlGroups))
    .sort((a, b) => {
      const aExp = new Date(a.regDeadlineAt).getTime() <= nowMs ? 1 : 0;
      const bExp = new Date(b.regDeadlineAt).getTime() <= nowMs ? 1 : 0;
      if (aExp !== bExp) return aExp - bExp;
      return new Date(a.regDeadlineAt).getTime() - new Date(b.regDeadlineAt).getTime();
    });
}

export function reconcileOfflineKconCalendar(
  activities: KconActivity[],
  drlGroups: DrlGroup[],
  nowInput: Date | string = REFERENCE_NOW_ISO,
): KconCalendarEvent[] {
  const nowMs = new Date(nowInput).getTime();
  const events: KconCalendarEvent[] = [];

  for (const act of activities) {
    if (act.userStatus === 'skipped') continue;
    const grp = drlGroups.find((g) => g.id === act.drlGroupId);
    const drlAllowed = !grp || !grp.done || grp.overrideSuggest;
    const regClosed = new Date(act.regDeadlineAt).getTime() <= nowMs;

    if (act.userStatus === 'suggested' && !act.hasConflict && drlAllowed && !regClosed) {
      events.push({
        id: act.gcalRegOpenEventId || `cal-open-${act.id}`,
        activityId: act.id,
        kind: 'reg_open',
        summary: `[Mở đơn KCON] ${act.shortTitle}`,
        startAt: act.regOpenAt,
        endAt: addMinutesIso(act.regOpenAt, 30),
        location: act.location,
        reminderText: 'Nhắc khi mở đơn',
        source: 'ueh',
      });
    }

    if (act.userStatus === 'saved') {
      events.push({
        id: act.gcalEventId || `cal-ev-${act.id}`,
        activityId: act.id,
        kind: 'event',
        summary: `[Sự kiện KCON] ${act.title}`,
        startAt: act.eventStartAt,
        endAt: act.eventEndAt,
        location: act.location,
        reminderText: 'Nhắc trước 1 ngày',
        source: 'ueh',
      });
    }
  }

  return events;
}

export function buildCombinedDayData(
  weekDays: WeekDayRange[],
  personalEvents: PersonalEvent[],
  activities: KconActivity[],
  drlGroups: DrlGroup[],
): CombinedWeekDay[] {
  const days: CombinedWeekDay[] = weekDays.map((d) => ({
    ...d,
    personal: [],
    kcon: [],
  }));

  for (const pe of personalEvents) {
    const ms = new Date(pe.startAt).getTime();
    const idx = days.findIndex((d) => ms >= d.startMs && ms <= d.endMs);
    if (idx >= 0) {
      days[idx].personal.push({
        id: pe.id,
        timeMs: ms,
        timeRange: `${formatTimeHM(pe.startAt)}–${formatTimeHM(pe.endAt)}`,
        title: pe.title,
        source: pe.source,
      });
    }
  }

  for (const act of activities) {
    if (act.userStatus === 'skipped') continue;
    const grp = drlGroups.find((g) => g.id === act.drlGroupId) || drlGroups[0];
    const shortName = grp ? grp.shortName : 'ĐRL';

    const openMs = new Date(act.regOpenAt).getTime();
    const openIdx = days.findIndex((d) => openMs >= d.startMs && openMs <= d.endMs);
    if (openIdx >= 0) {
      days[openIdx].kcon.push({
        timeMs: openMs,
        timeText: formatTimeHM(act.regOpenAt),
        kind: 'open',
        kindLabel: 'Mở đơn',
        title: act.shortTitle,
        sub: `${shortName} · +${act.drlPoints}đ`,
        status: act.userStatus,
        hasConflict: false,
        activityId: act.id,
      });
    }

    const evMs = new Date(act.eventStartAt).getTime();
    const evIdx = days.findIndex((d) => evMs >= d.startMs && evMs <= d.endMs);
    if (evIdx >= 0) {
      days[evIdx].kcon.push({
        timeMs: evMs,
        timeText: `${formatTimeHM(act.eventStartAt)}–${formatTimeHM(act.eventEndAt)}`,
        kind: 'event',
        kindLabel: 'Diễn ra',
        title: act.shortTitle,
        sub: `${act.location} · +${act.drlPoints}đ ${shortName}`,
        status: act.userStatus,
        hasConflict: act.hasConflict,
        conflictSummary: act.conflictSummary,
        activityId: act.id,
      });
    }
  }

  for (const d of days) {
    d.personal.sort((a, b) => a.timeMs - b.timeMs);
    d.kcon.sort((a, b) => a.timeMs - b.timeMs);
  }
  return days;
}
