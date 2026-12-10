export const DAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;

export const DEFAULT_REFERENCE_NOW_ISO = '2026-12-10T14:45:00+07:00';
export const GCAL_CALENDAR_NAME = 'KCON - Cơ hội KQM';

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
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

export function makeVnDate(year: number, month1: number, day: number, hour: number, minute: number): Date {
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

export function toVnDatetimeInput(iso: string): string {
  const p = getVnParts(iso);
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)}T${pad2(p.hour)}:${pad2(p.minute)}`;
}

export function parseVnDatetimeInput(val: string): string {
  const s = String(val || '').trim();
  if (!s) return '';
  if (/[zZ]|[+\-]\d{2}:\d{2}$/.test(s)) return new Date(s).toISOString();
  return new Date(`${s}:00+07:00`).toISOString();
}

export interface WeekDayInfo {
  idx: number;
  label: string;
  dateNum: string;
  monthNum: string;
  fullDate: string;
  startMs: number;
  endMs: number;
}

export interface WeekRange {
  start: Date;
  end: Date;
  timeMin: string;
  timeMax: string;
  days: WeekDayInfo[];
}

export function getActiveWeekRange(nowDate: Date, weekOffset = 0): WeekRange {
  const p = getVnParts(nowDate);
  const monday = makeVnDate(p.year, p.month, p.day - p.monIdx + weekOffset * 7, 0, 0);
  const sundayEnd = new Date(monday.getTime() + 7 * 86400000 - 1);
  const days: WeekDayInfo[] = [];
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
  return {
    start: monday,
    end: sundayEnd,
    timeMin: monday.toISOString(),
    timeMax: sundayEnd.toISOString(),
    days,
  };
}

export function formatCountdown(regDeadlineAt: string, nowDate: Date) {
  const diffMs = new Date(regDeadlineAt).getTime() - nowDate.getTime();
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

export function formatPublishedAgo(iso: string, nowDate: Date): string {
  const diffMs = nowDate.getTime() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return formatDateShort(iso);
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `Đăng ${Math.max(1, mins)} phút trước`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Đăng ${hrs} giờ trước`;
  const days = Math.floor(hrs / 24);
  return `Đăng ${days} ngày trước`;
}
