import { Platform } from 'react-native';
import { KconCalendarEvent, PersonalEvent } from '../types/kcon';

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
const GOOGLE_OAUTH_SCOPES = [
  'openid',
  'email',
  'profile',
  'https://www.googleapis.com/auth/calendar',
].join(' ');

interface GoogleTokenResponse {
  access_token?: string;
  scope?: string;
  error?: string;
  error_description?: string;
}

interface GoogleWebWindow {
  google?: {
    accounts?: {
      oauth2?: {
        initTokenClient: (cfg: {
          client_id: string;
          scope: string;
          hd?: string;
          prompt?: string;
          callback: (resp: GoogleTokenResponse) => void;
          error_callback?: (err: { message?: string }) => void;
        }) => { requestAccessToken: (opts?: { prompt?: string }) => void };
      };
    };
  };
}

function loadGsiScriptWeb(): Promise<void> {
  if (Platform.OS !== 'web' || typeof document === 'undefined' || typeof window === 'undefined') {
    return Promise.reject(new Error('Google OAuth popup chỉ khả dụng trên trình duyệt Web.'));
  }
  const win = window as unknown as GoogleWebWindow;
  if (win.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  return new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GSI_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () =>
        reject(new Error('Không thể tải Google Identity Services.')),
      );
      return;
    }
    const script = document.createElement('script');
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Không thể tải Google Identity Services.'));
    document.head.appendChild(script);
  });
}

export async function signInWithUehGoogleCalendarWeb(clientId: string): Promise<{
  accessToken: string;
  personalEvents: PersonalEvent[];
  calendarError?: string | null;
}> {
  const cleanCid = clientId.trim();
  if (!cleanCid) {
    throw new Error('Thiếu Google OAuth Client ID.');
  }
  await loadGsiScriptWeb();
  const win = window as unknown as GoogleWebWindow;
  const oauth2 = win.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error('Google OAuth Client chưa sẵn sàng.');
  }

  const { accessToken, hasCalendarScope } = await new Promise<{
    accessToken: string;
    hasCalendarScope: boolean;
  }>((resolve, reject) => {
    const tc = oauth2.initTokenClient({
      client_id: cleanCid,
      scope: GOOGLE_OAUTH_SCOPES,
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error_description || resp.error || 'Đã hủy đăng nhập Google OAuth.'));
          return;
        }
        const granted = !resp.scope || resp.scope.includes('/auth/calendar');
        resolve({ accessToken: resp.access_token, hasCalendarScope: granted });
      },
      error_callback: (err) => {
        reject(new Error(err?.message || 'Cửa sổ Google OAuth bị đóng.'));
      },
    });
    tc.requestAccessToken({ prompt: 'consent select_account' });
  });

  if (!hasCalendarScope) {
    return {
      accessToken,
      personalEvents: [],
      calendarError:
        'Bạn chưa tick ô cấp quyền Google Calendar ở cửa sổ Google (hãy đăng nhập lại và tick quyền Google Calendar).',
    };
  }

  const now = Date.now();
  const params = new URLSearchParams({
    timeMin: new Date(now - 14 * 24 * 3600_000).toISOString(),
    timeMax: new Date(now + 60 * 24 * 3600_000).toISOString(),
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: '60',
  });

  let personalEvents: PersonalEvent[] = [];
  let calendarError: string | null = null;
  try {
    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );
    if (!res.ok) {
      const errJson = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      const rawMsg = errJson?.error?.message || `HTTP ${res.status}`;
      calendarError =
        res.status === 403 && /has not been used|disabled|accessNotConfigured/i.test(rawMsg)
          ? 'Google Calendar API chưa được bật trong Google Cloud Console.'
          : `Google Calendar (${res.status}): ${rawMsg}`;
    } else {
      const json = (await res.json()) as {
        items?: Array<{
          id?: string;
          summary?: string;
          status?: string;
          start?: { dateTime?: string; date?: string };
          end?: { dateTime?: string; date?: string };
        }>;
      };
      personalEvents = (json.items || [])
        .filter((ev) => ev.status !== 'cancelled' && ev.start && ev.end)
        .map((ev, idx): PersonalEvent | null => {
          const startAt = ev.start?.dateTime || (ev.start?.date ? `${ev.start.date}T07:00:00+07:00` : '');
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
    }
  } catch (err) {
    calendarError = err instanceof Error ? err.message : 'Lỗi kết nối Google Calendar.';
  }

  return { accessToken, personalEvents, calendarError };
}

export async function syncKconSecondaryCalendarWeb(
  accessToken: string,
  calendarName: string,
  events: KconCalendarEvent[],
): Promise<{ kconCalendarId: string | null; pushedCount: number; error: string | null }> {
  try {
    const listRes = await fetch('https://www.googleapis.com/calendar/v3/users/me/calendarList', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!listRes.ok) {
      const errJson = (await listRes.json().catch(() => ({}))) as { error?: { message?: string } };
      return {
        kconCalendarId: null,
        pushedCount: 0,
        error: errJson?.error?.message || `HTTP ${listRes.status} khi đọc lịch Google.`,
      };
    }
    const listJson = (await listRes.json()) as {
      items?: Array<{ id?: string; summary?: string }>;
    };
    let kconCalId = listJson.items?.find((c) => c.summary === calendarName && c.id)?.id || null;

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
      if (createRes.ok) {
        const created = (await createRes.json()) as { id?: string };
        kconCalId = created.id || null;
      }
    }

    if (!kconCalId) {
      return { kconCalendarId: null, pushedCount: 0, error: 'Không tạo được lịch phụ KCON.' };
    }

    const existingKeys = new Set<string>();
    const existingRes = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(kconCalId)}/events?maxResults=100`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );
    if (existingRes.ok) {
      const existingJson = (await existingRes.json()) as {
        items?: Array<{
          summary?: string;
          start?: { dateTime?: string };
          extendedProperties?: { private?: Record<string, string> };
        }>;
      };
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
      kconCalendarId: null,
      pushedCount: 0,
      error: err instanceof Error ? err.message : 'Lỗi đồng bộ lịch phụ Google.',
    };
  }
}
