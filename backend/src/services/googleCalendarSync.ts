import type { KconCalendarEvent, PersonalEvent } from '../types/kcon.js';

export interface GooglePrimaryEventItem {
  id?: string;
  summary?: string;
  status?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
  extendedProperties?: {
    private?: Record<string, string>;
  };
}

export interface GoogleCalendarSyncResult {
  personalEvents: PersonalEvent[] | null;
  kconCalendarId: string | null;
  pushedCount: number;
  error: string | null;
}

async function readGoogleError(res: Response, fallback: string): Promise<string> {
  const payload = (await res.json().catch(() => ({}))) as {
    error?: { message?: string; status?: string };
  };
  const rawMsg = payload?.error?.message || fallback;
  if (
    res.status === 403 &&
    /has not been used|disabled|accessNotConfigured/i.test(rawMsg)
  ) {
    return 'Google Calendar API chưa được bật trong Google Cloud Console (APIs & Services -> Enable Google Calendar API).';
  }
  if (res.status === 401) {
    return 'Phiên Google OAuth đã hết hạn — hãy đăng nhập lại để đồng bộ Google Calendar.';
  }
  return `Google Calendar (${res.status}): ${rawMsg}`;
}

export async function fetchGooglePrimaryEventsServer(accessToken: string): Promise<{
  events: PersonalEvent[] | null;
  error: string | null;
}> {
  try {
    const now = Date.now();
    const params = new URLSearchParams({
      timeMin: new Date(now - 14 * 24 * 3600_000).toISOString(),
      timeMax: new Date(now + 60 * 24 * 3600_000).toISOString(),
      singleEvents: 'true',
      orderBy: 'startTime',
      maxResults: '60',
    });
    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );
    if (!res.ok) {
      return {
        events: null,
        error: await readGoogleError(res, `HTTP ${res.status} khi đọc Google Calendar`),
      };
    }
    const data = (await res.json()) as { items?: GooglePrimaryEventItem[] };
    const items = Array.isArray(data.items) ? data.items : [];
    const mapped = items
      .filter((ev) => ev.status !== 'cancelled' && ev.start && ev.end)
      .map((ev, idx): PersonalEvent | null => {
        const startAt =
          ev.start?.dateTime || (ev.start?.date ? `${ev.start.date}T07:00:00+07:00` : '');
        const endAt = ev.end?.dateTime
          ? ev.end.dateTime
          : ev.start?.date
            ? `${ev.start.date}T17:00:00+07:00`
            : '';
        if (!startAt || !endAt) return null;
        if (new Date(startAt).getTime() >= new Date(endAt).getTime()) return null;
        return {
          id: ev.id ? `gcal-${ev.id}` : `gcal-${idx}-${Date.now()}`,
          title: ev.summary?.trim() || 'Sự kiện Google Calendar',
          startAt,
          endAt,
          source: 'google',
        };
      })
      .filter((x): x is PersonalEvent => Boolean(x));
    return { events: mapped, error: null };
  } catch (err) {
    return {
      events: null,
      error: err instanceof Error ? err.message : 'Lỗi kết nối tới Google Calendar.',
    };
  }
}

export async function syncKconSecondaryCalendarServer(
  accessToken: string,
  calendarName: string,
  events: KconCalendarEvent[],
  knownCalendarId?: string | null,
): Promise<{ kconCalendarId: string | null; pushedCount: number; error: string | null }> {
  try {
    let kconCalId = knownCalendarId || null;

    if (!kconCalId) {
      const listRes = await fetch(
        'https://www.googleapis.com/calendar/v3/users/me/calendarList',
        { headers: { Authorization: `Bearer ${accessToken}` } },
      );
      if (!listRes.ok) {
        return {
          kconCalendarId: null,
          pushedCount: 0,
          error: await readGoogleError(listRes, `HTTP ${listRes.status} khi đọc danh sách lịch`),
        };
      }
      const listJson = (await listRes.json()) as {
        items?: Array<{ id?: string; summary?: string }>;
      };
      kconCalId = listJson.items?.find((c) => c.summary === calendarName && c.id)?.id || null;
    }

    if (!kconCalId) {
      const createRes = await fetch('https://www.googleapis.com/calendar/v3/calendars', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          summary: calendarName,
          description: 'Lịch phụ đồng bộ cơ hội & điểm rèn luyện từ KCON UEH.',
          timeZone: 'Asia/Ho_Chi_Minh',
        }),
      });
      if (!createRes.ok) {
        return {
          kconCalendarId: null,
          pushedCount: 0,
          error: await readGoogleError(createRes, `HTTP ${createRes.status} khi tạo lịch phụ`),
        };
      }
      const created = (await createRes.json()) as { id?: string };
      kconCalId = created.id || null;
    }

    if (!kconCalId) {
      return {
        kconCalendarId: null,
        pushedCount: 0,
        error: 'Không nhận được ID lịch phụ từ Google Calendar.',
      };
    }

    // Read existing events on secondary calendar to avoid creating duplicates on repeated syncs
    const existingKeys = new Set<string>();
    const existingRes = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(kconCalId)}/events?maxResults=100`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );
    if (existingRes.ok) {
      const existingJson = (await existingRes.json()) as { items?: GooglePrimaryEventItem[] };
      for (const item of existingJson.items || []) {
        const kId = item.extendedProperties?.private?.kconEventId;
        if (kId) existingKeys.add(kId);
        if (item.summary && item.start?.dateTime) {
          existingKeys.add(`${item.summary}|${item.start.dateTime.slice(0, 16)}`);
        }
      }
    }

    let pushedCount = 0;
    for (const ev of events.slice(0, 12)) {
      const dedupeKey = `${ev.summary}|${ev.startAt.slice(0, 16)}`;
      if (existingKeys.has(ev.id) || existingKeys.has(dedupeKey)) continue;

      const postRes = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(kconCalId)}/events`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            summary: ev.summary,
            location: ev.location,
            description: `${ev.reminderText} · Đồng bộ tự động bởi KCON UEH`,
            start: { dateTime: ev.startAt, timeZone: 'Asia/Ho_Chi_Minh' },
            end: { dateTime: ev.endAt, timeZone: 'Asia/Ho_Chi_Minh' },
            extendedProperties: {
              private: {
                kconEventId: ev.id,
                kconActivityId: ev.activityId,
              },
            },
          }),
        },
      );
      if (postRes.ok) {
        pushedCount += 1;
        existingKeys.add(ev.id);
        existingKeys.add(dedupeKey);
      }
    }

    return { kconCalendarId: kconCalId, pushedCount, error: null };
  } catch (err) {
    return {
      kconCalendarId: knownCalendarId || null,
      pushedCount: 0,
      error: err instanceof Error ? err.message : 'Lỗi đồng bộ lịch phụ Google Calendar.',
    };
  }
}

export async function runLiveGoogleCalendarSync(options: {
  accessToken: string;
  calendarName: string;
  kconEvents: KconCalendarEvent[];
  knownCalendarId?: string | null;
}): Promise<GoogleCalendarSyncResult> {
  const primary = await fetchGooglePrimaryEventsServer(options.accessToken);
  if (primary.error && !primary.events) {
    return {
      personalEvents: null,
      kconCalendarId: options.knownCalendarId ?? null,
      pushedCount: 0,
      error: primary.error,
    };
  }

  const secondary = await syncKconSecondaryCalendarServer(
    options.accessToken,
    options.calendarName,
    options.kconEvents,
    options.knownCalendarId,
  );

  return {
    personalEvents: primary.events,
    kconCalendarId: secondary.kconCalendarId,
    pushedCount: secondary.pushedCount,
    error: primary.error || secondary.error,
  };
}
