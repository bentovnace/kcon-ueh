import { PersonalEvent } from '../types/kcon';
import { pad2 } from './dateAndSchedule';

/**
 * Lightweight RFC 5545 parser used as an offline fallback when the backend is unreachable.
 * Supports line unfolding, UID / SUMMARY / DTSTART / DTEND / LOCATION,
 * UTC (Z), TZID=Asia/Ho_Chi_Minh and floating local timestamps (treated as +07:00).
 */
function unfold(text: string): string[] {
  const raw = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const lines: string[] = [];
  for (const line of raw) {
    if ((line.startsWith(' ') || line.startsWith('\t')) && lines.length > 0) {
      lines[lines.length - 1] += line.slice(1);
    } else {
      lines.push(line);
    }
  }
  return lines;
}

function unescapeIcs(value: string): string {
  return value
    .replace(/\\n/gi, ' ')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .trim();
}

function toVnIso(value: string): string | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?)?(Z)?$/.exec(value.trim());
  if (!m) return null;
  const [, y, mo, d, h = '00', mi = '00', s = '00', z] = m;
  if (z) {
    const ms = Date.UTC(+y, +mo - 1, +d, +h, +mi, +s);
    if (Number.isNaN(ms)) return null;
    const vn = new Date(ms + 7 * 3600000);
    return `${vn.getUTCFullYear()}-${pad2(vn.getUTCMonth() + 1)}-${pad2(vn.getUTCDate())}T${pad2(vn.getUTCHours())}:${pad2(vn.getUTCMinutes())}:${pad2(vn.getUTCSeconds())}+07:00`;
  }
  return `${y}-${mo}-${d}T${h}:${mi}:${s}+07:00`;
}

export function parseIcsTimetableOffline(icsText: string): PersonalEvent[] {
  const lines = unfold(String(icsText || ''));
  const events: PersonalEvent[] = [];
  let current: Record<string, string> | null = null;
  let seq = 0;

  for (const line of lines) {
    if (/^BEGIN:VEVENT/i.test(line)) {
      current = {};
      continue;
    }
    if (/^END:VEVENT/i.test(line)) {
      if (current && current.DTSTART && current.DTEND) {
        const startAt = toVnIso(current.DTSTART);
        const endAt = toVnIso(current.DTEND);
        if (startAt && endAt && new Date(startAt).getTime() < new Date(endAt).getTime()) {
          const title = unescapeIcs(current.SUMMARY || 'Lịch học UEH');
          const location = current.LOCATION ? unescapeIcs(current.LOCATION) : '';
          events.push({
            id: current.UID ? `ics-${current.UID}` : `ics-${++seq}`,
            title: location ? `${title} (${location})` : title,
            startAt,
            endAt,
            source: 'ueh',
          });
        }
      }
      current = null;
      continue;
    }
    if (!current) continue;
    const idx = line.indexOf(':');
    if (idx < 0) continue;
    const key = line.slice(0, idx).split(';')[0].toUpperCase();
    current[key] = line.slice(idx + 1);
  }

  return events;
}
