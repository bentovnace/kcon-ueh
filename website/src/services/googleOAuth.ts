import type { KconCalendarEvent, PersonalEvent } from '../types/kcon';

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
const GOOGLE_OAUTH_SCOPES = [
  'openid',
  'email',
  'profile',
  'https://www.googleapis.com/auth/calendar.readonly',
  'https://www.googleapis.com/auth/calendar.events',
].join(' ');

interface GoogleTokenResponse {
  access_token?: string;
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

export async function requestGoogleOAuthToken(clientId: string): Promise<string> {
  const cleanClientId = clientId.trim();
  if (!cleanClientId) {
    throw new Error('Thiếu Google OAuth Client ID.');
  }

  await loadGoogleIdentityScript();
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error('Google OAuth Client chưa sẵn sàng trên trình duyệt.');
  }

  return new Promise<string>((resolve, reject) => {
    const tokenClient = oauth2.initTokenClient({
      client_id: cleanClientId,
      scope: GOOGLE_OAUTH_SCOPES,
      hd: 'st.ueh.edu.vn',
      prompt: 'select_account',
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(
            new Error(resp.error_description || resp.error || 'Đã hủy đăng nhập Google OAuth.')
          );
          return;
        }
        resolve(resp.access_token);
      },
      error_callback: (err) => {
        reject(new Error(err?.message || 'Cửa sổ Google OAuth bị đóng hoặc chặn popup.'));
      },
    });
    tokenClient.requestAccessToken({ prompt: 'select_account' });
  });
}

interface GoogleCalendarApiEvent {
  id?: string;
  summary?: string;
  status?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
}

export async function fetchGooglePrimaryEvents(accessToken: string): Promise<PersonalEvent[]> {
  const now = Date.now();
  const timeMin = new Date(now - 7 * 24 * 3600_000).toISOString();
  const timeMax = new Date(now + 21 * 24 * 3600_000).toISOString();
  const params = new URLSearchParams({
    timeMin,
    timeMax,
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: '40',
  });

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    return [];
  }
  const data = (await res.json()) as { items?: GoogleCalendarApiEvent[] };
  const items = Array.isArray(data.items) ? data.items : [];

  return items
    .filter((ev) => ev.status !== 'cancelled' && ev.start && ev.end)
    .map((ev, idx): PersonalEvent | null => {
      const startAt = ev.start?.dateTime || (ev.start?.date ? `${ev.start.date}T07:00:00+07:00` : '');
      const endAt = ev.end?.dateTime || (ev.end?.date ? `${ev.end.date}T17:00:00+07:00` : '');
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

export async function syncKconSecondaryCalendar(
  accessToken: string,
  calendarName: string,
  events: KconCalendarEvent[]
): Promise<string | null> {
  try {
    const listRes = await fetch('https://www.googleapis.com/calendar/v3/users/me/calendarList', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!listRes.ok) return null;
    const listJson = (await listRes.json()) as {
      items?: Array<{ id?: string; summary?: string }>;
    };
    let kconCalId =
      listJson.items?.find((c) => c.summary === calendarName && c.id)?.id || null;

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

    if (!kconCalId) return null;

    for (const ev of events.slice(0, 6)) {
      await fetch(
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
          }),
        }
      ).catch(() => undefined);
    }

    return kconCalId;
  } catch {
    return null;
  }
}

export async function signInWithUehGoogleCalendar(clientId: string): Promise<{
  accessToken: string;
  personalEvents: PersonalEvent[];
}> {
  const accessToken = await requestGoogleOAuthToken(clientId);
  const personalEvents = await fetchGooglePrimaryEvents(accessToken).catch(() => []);
  return { accessToken, personalEvents };
}
