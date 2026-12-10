import { AppError } from '../../services/validation.js';
import type { PersonalEvent } from '../../types/kcon.js';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toVnIsoString(ms: number): string {
  if (!Number.isFinite(ms)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Mốc thời gian trong tệp .ics không hợp lệ.');
  }
  const vn = new Date(ms + 7 * 3_600_000);
  const y = vn.getUTCFullYear();
  const m = pad2(vn.getUTCMonth() + 1);
  const d = pad2(vn.getUTCDate());
  const hh = pad2(vn.getUTCHours());
  const mm = pad2(vn.getUTCMinutes());
  const ss = pad2(vn.getUTCSeconds());
  return `${y}-${m}-${d}T${hh}:${mm}:${ss}+07:00`;
}

function unescapeIcsText(value: string): string {
  return value
    .replace(/\\n/gi, ' ')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .trim();
}

function unfoldIcsLines(rawText: string): string[] {
  const normalized = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rawLines = normalized.split('\n');
  const unfolded: string[] = [];
  for (const line of rawLines) {
    if ((line.startsWith(' ') || line.startsWith('\t')) && unfolded.length > 0) {
      unfolded[unfolded.length - 1] += line.slice(1);
    } else {
      unfolded.push(line);
    }
  }
  return unfolded;
}

function parseIcsTimestampToMs(rawValue: string, paramsPart: string): number {
  const val = rawValue.trim();
  const tzMatch = paramsPart.match(/TZID=([^;:]+)/i);
  const tzid = tzMatch ? tzMatch[1].trim() : '';

  // Format: YYYYMMDDTHHMMSSZ (UTC)
  const utcMatch = val.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);
  if (utcMatch) {
    const [, y, m, d, hh, mm, ss] = utcMatch;
    return Date.UTC(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss));
  }

  // Format: YYYYMMDDTHHMMSS (local or TZID)
  const localMatch = val.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})$/);
  if (localMatch) {
    const [, y, m, d, hh, mm, ss] = localMatch;
    if (tzid && tzid !== 'Asia/Ho_Chi_Minh' && tzid !== 'Asia/Saigon') {
      // Fallback: if another IANA TZID is given, try Intl or assume +07:00
      if (tzid === 'UTC' || tzid === 'Etc/UTC') {
        return Date.UTC(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss));
      }
    }
    // Asia/Ho_Chi_Minh is UTC+7
    return Date.UTC(Number(y), Number(m) - 1, Number(d), Number(hh) - 7, Number(mm), Number(ss));
  }

  // Format: YYYYMMDD (all-day date -> 00:00:00+07:00)
  const dateOnlyMatch = val.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (dateOnlyMatch) {
    const [, y, m, d] = dateOnlyMatch;
    return Date.UTC(Number(y), Number(m) - 1, Number(d), -7, 0, 0);
  }

  throw new AppError(
    400,
    'VALIDATION_ERROR',
    `Định dạng thời gian "${val}" trong tệp .ics không hợp lệ.`,
  );
}

export function parseUehIcsTimetable(icsText: string): PersonalEvent[] {
  if (typeof icsText !== 'string' || !icsText.trim()) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Nội dung tệp lịch .ics không được để trống.');
  }

  const lines = unfoldIcsLines(icsText);
  const events: PersonalEvent[] = [];

  let inEvent = false;
  let current: {
    uid?: string;
    summary?: string;
    dtStartRaw?: { val: string; params: string };
    dtEndRaw?: { val: string; params: string };
    location?: string;
  } = {};

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    if (trimmed === 'BEGIN:VEVENT') {
      inEvent = true;
      current = {};
      continue;
    }

    if (trimmed === 'END:VEVENT') {
      if (inEvent) {
        if (!current.dtStartRaw || !current.dtEndRaw) {
          throw new AppError(
            400,
            'VALIDATION_ERROR',
            'Sự kiện VEVENT trong tệp .ics thiếu DTSTART hoặc DTEND.',
          );
        }

        const startMs = parseIcsTimestampToMs(
          current.dtStartRaw.val,
          current.dtStartRaw.params,
        );
        const endMs = parseIcsTimestampToMs(
          current.dtEndRaw.val,
          current.dtEndRaw.params,
        );

        if (startMs >= endMs) {
          throw new AppError(
            400,
            'VALIDATION_ERROR',
            `Sự kiện "${current.summary || current.uid || 'VEVENT'}" có DTEND nhỏ hơn hoặc bằng DTSTART.`,
          );
        }

        const summary = unescapeIcsText(current.summary || 'Lịch học UEH');
        const location = current.location ? unescapeIcsText(current.location) : '';
        const title =
          location && !summary.includes(location)
            ? `${summary} (${location})`
            : summary;

        const uid = current.uid
          ? unescapeIcsText(current.uid).replace(/[^a-zA-Z0-9._-]/g, '_')
          : `ics-${events.length + 1}`;

        events.push({
          id: uid,
          title,
          startAt: toVnIsoString(startMs),
          endAt: toVnIsoString(endMs),
          source: 'ueh',
        });
      }
      inEvent = false;
      current = {};
      continue;
    }

    if (!inEvent) continue;

    const colonIdx = line.indexOf(':');
    if (colonIdx <= 0) continue;

    const left = line.slice(0, colonIdx);
    const val = line.slice(colonIdx + 1);
    const semiIdx = left.indexOf(';');
    const propName = (semiIdx >= 0 ? left.slice(0, semiIdx) : left).trim().toUpperCase();
    const params = semiIdx >= 0 ? left.slice(semiIdx + 1) : '';

    if (propName === 'UID') {
      current.uid = val;
    } else if (propName === 'SUMMARY') {
      current.summary = val;
    } else if (propName === 'DTSTART') {
      current.dtStartRaw = { val, params };
    } else if (propName === 'DTEND') {
      current.dtEndRaw = { val, params };
    } else if (propName === 'LOCATION') {
      current.location = val;
    }
  }

  if (events.length === 0) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Không tìm thấy sự kiện VEVENT hợp lệ nào trong tệp .ics.',
    );
  }

  return events;
}
