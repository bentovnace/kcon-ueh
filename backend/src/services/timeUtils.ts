const DAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;

export interface VnDateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  monIdx: number;
  dayLabel: string;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function getVnParts(dateInput: string | Date): VnDateParts {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const vn = new Date(d.getTime() + 7 * 3_600_000);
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

export function addMinutesIso(isoStr: string, minutes: number): string {
  const ms = new Date(isoStr).getTime();
  return new Date(ms + Number(minutes || 0) * 60_000).toISOString();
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

export interface CountdownFormatted {
  long: string;
  short: string;
  expired: boolean;
  urgent: boolean;
}

export function formatCountdown(regDeadlineAt: string, referenceNow: string | Date): CountdownFormatted {
  const ref = referenceNow instanceof Date ? referenceNow : new Date(referenceNow);
  const diffMs = new Date(regDeadlineAt).getTime() - ref.getTime();
  if (Number.isNaN(diffMs) || diffMs <= 0) {
    return { long: 'Đã đóng đơn', short: 'Hết hạn', expired: true, urgent: false };
  }
  if (diffMs < 86_400_000) {
    const hrs = Math.floor(diffMs / 3_600_000);
    const mins = Math.floor((diffMs % 3_600_000) / 60_000);
    return {
      long: `${pad2(hrs)}h ${pad2(mins)}m`,
      short: `${hrs}h${pad2(mins)}`,
      expired: false,
      urgent: true,
    };
  }
  const days = Math.floor(diffMs / 86_400_000);
  return {
    long: `Còn ${days} ngày`,
    short: `Còn ${days}n`,
    expired: false,
    urgent: false,
  };
}
