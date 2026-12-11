import type { KconCalendarEvent, PersonalEvent } from '../types/kcon';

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

interface GoogleTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

interface GoogleAccountsOAuth2 {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    hd?: string;
    prompt?: string;
    callback: (resp: GoogleTokenResponse) => void;
    error_callback?: (err: { type?: string; message?: string }) => void;
  }) => GoogleTokenClient;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: GoogleAccountsOAuth2;
      };
    };
  }
}

let gsiLoadPromise: Promise<void> | null = null;

export function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google OAuth chỉ khả dụng trên trình duyệt.'));
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gsiLoadPromise) return gsiLoadPromise;

  gsiLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GSI_SCRIPT_SRC}"]`
    );
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => {
        gsiLoadPromise = null;
        reject(new Error('Không thể tải Google Identity Services.'));
      });
      return;
    }

    const script = document.createElement('script');
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gsiLoadPromise = null;
      reject(new Error('Không thể tải Google Identity Services.'));
    };
    document.head.appendChild(script);
  });

  return gsiLoadPromise;
}

export async function requestGoogleOAuthToken(clientId: string): Promise<{
  accessToken: string;
  hasCalendarScope: boolean;
}> {
  const cleanClientId = clientId.trim();
  if (!cleanClientId) {
    throw new Error('Thiếu Google OAuth Client ID.');
  }

  await loadGoogleIdentityScript();
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error('Google OAuth Client chưa sẵn sàng trên trình duyệt.');
  }

  return new Promise<{ accessToken: string; hasCalendarScope: boolean }>((resolve, reject) => {
    const tokenClient = oauth2.initTokenClient({
      client_id: cleanClientId,
      scope: GOOGLE_OAUTH_SCOPES,
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(
            new Error(resp.error_description || resp.error || 'Đã hủy đăng nhập Google OAuth.')
          );
          return;
        }
        const hasCalendarScope = !resp.scope || resp.scope.includes('/auth/calendar');
        resolve({ accessToken: resp.access_token, hasCalendarScope });
      },
      error_callback: (err) => {
        reject(new Error(err?.message || 'Cửa sổ Google OAuth bị đóng hoặc chặn popup.'));
      },
    });
    tokenClient.requestAccessToken({ prompt: 'consent select_account' });
  });
}

interface GoogleCalendarApiEvent {
  id?: string;
  summary?: string;
  status?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
  extendedProperties?: { private?: Record<string, string> };
}

async function readGoogleCalError(res: Response, fallback: string): Promise<string> {
  const payload = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
  const rawMsg = payload?.error?.message || fallback;
  if (res.status === 403 && /has not been used|disabled|accessNotConfigured/i.test(rawMsg)) {
    return 'Google Calendar API chưa được bật trong Google Cloud Console (hãy bật Google Calendar API).';
  }
  if (res.status === 401) {
    return 'Phiên Google OAuth đã hết hạn — bấm Kết nối / Đăng nhập lại.';
  }
  return `Google Calendar (${res.status}): ${rawMsg}`;
}

export async function fetchGooglePrimaryEvents(accessToken: string): Promise<{
  events: PersonalEvent[] | null;
  error: string | null;
}> {
  try {
    const now = Date.now();
    const timeMin = new Date(now - 14 * 24 * 3600_000).toISOString();
    const timeMax = new Date(now + 60 * 24 * 3600_000).toISOString();
    const params = new URLSearchParams({
      timeMin,
      timeMax,
      singleEvents: 'true',
      orderBy: 'startTime',
      maxResults: '60',
    });

    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    if (!res.ok) {
      return {
        events: null,
        error: await readGoogleCalError(res, `HTTP ${res.status} khi đọc Google Calendar`),
      };
    }
    const data = (await res.json()) as { items?: GoogleCalendarApiEvent[] };
    const items = Array.isArray(data.items) ? data.items : [];

    const events = items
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

    return { events, error: null };
  } catch (err) {
    return {
      events: null,
      error: err instanceof Error ? err.message : 'Không thể kết nối Google Calendar.',
    };
  }
}

export async function syncKconSecondaryCalendar(
  accessToken: string,
  calendarName: string,
  events: KconCalendarEvent[],
  knownCalendarId?: string | null
): Promise<{ kconCalendarId: string | null; pushedCount: number; error: string | null }> {
  try {
    let kconCalId = knownCalendarId || null;

    if (!kconCalId) {
      const listRes = await fetch('https://www.googleapis.com/calendar/v3/users/me/calendarList', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!listRes.ok) {
        return {
          kconCalendarId: null,
          pushedCount: 0,
          error: await readGoogleCalError(listRes, `HTTP ${listRes.status} khi đọc danh sách lịch`),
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
          error: await readGoogleCalError(createRes, `HTTP ${createRes.status} khi tạo lịch phụ`),
        };
      }
      const created = (await createRes.json()) as { id?: string };
      kconCalId = created.id || null;
    }

    if (!kconCalId) {
      return { kconCalendarId: null, pushedCount: 0, error: 'Không tạo được lịch phụ trên Google.' };
    }

    const existingKeys = new Set<string>();
    const existingRes = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(kconCalId)}/events?maxResults=100`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (existingRes.ok) {
      const existingJson = (await existingRes.json()) as { items?: GoogleCalendarApiEvent[] };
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
        }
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

export async function signInWithUehGoogleCalendar(
  clientId: string,
  calendarName = 'KCON - Cơ hội KQM',
  kconEvents: KconCalendarEvent[] = []
): Promise<{
  accessToken: string;
  personalEvents: PersonalEvent[];
  kconCalendarId: string | null;
  pushedCount: number;
  calendarError: string | null;
}> {
  const { accessToken, hasCalendarScope } = await requestGoogleOAuthToken(clientId);
  if (!hasCalendarScope) {
    return {
      accessToken,
      personalEvents: [],
      kconCalendarId: null,
      pushedCount: 0,
      calendarError:
        'Bạn chưa tick ô cấp quyền Google Calendar ở cửa sổ Google (hãy kết nối lại và tick chọn quyền Google Calendar).',
    };
  }
  const primaryRes = await fetchGooglePrimaryEvents(accessToken);
  const secondaryRes = await syncKconSecondaryCalendar(accessToken, calendarName, kconEvents);
  return {
    accessToken,
    personalEvents: primaryRes.events ?? [],
    kconCalendarId: secondaryRes.kconCalendarId,
    pushedCount: secondaryRes.pushedCount,
    calendarError: primaryRes.error || secondaryRes.error,
  };
}
