import type {
  AdminActivityPayload,
  AuthState,
  DrlGroup,
  KconActivity,
  KconCalendarEvent,
  KconNotification,
  KconStateSnapshot,
  PersonalEvent,
  UehProviderStatus,
} from '../types/kcon';

const BASE_URL = (import.meta.env?.VITE_API_BASE_URL as string | undefined) || 'http://localhost:4000';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...(init?.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data as T;
}

export const kconApi = {
  baseUrl: BASE_URL,

  getState(): Promise<KconStateSnapshot> {
    return request<KconStateSnapshot>('/api/state');
  },

  loginUeh(payload?: {
    accessToken?: string;
    idToken?: string;
    email?: string;
    userName?: string;
    calendarConnected?: boolean;
    kconCalendarId?: string | null;
    lastError?: string | null;
    personalEvents?: PersonalEvent[];
  }): Promise<{
    auth: AuthState;
    message: string;
    personalEvents?: PersonalEvent[];
    activities?: KconActivity[];
    kconCalendarEvents?: KconCalendarEvent[];
  }> {
    return request('/api/auth/ueh', {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    });
  },

  loginBtc(department?: string): Promise<{ auth: AuthState; message: string }> {
    return request('/api/auth/btc', {
      method: 'POST',
      body: JSON.stringify(department ? { department } : {}),
    });
  },

  logout(): Promise<{ auth: AuthState; message: string }> {
    return request('/api/auth/logout', { method: 'POST', body: '{}' });
  },

  createActivity(payload: AdminActivityPayload): Promise<{
    activity: KconActivity;
    notification: KconNotification | null;
    kconCalendarEvents: KconCalendarEvent[];
  }> {
    return request('/api/activities', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateActivity(
    id: string,
    payload: Partial<AdminActivityPayload>
  ): Promise<{
    activity: KconActivity;
    notification: KconNotification | null;
    kconCalendarEvents: KconCalendarEvent[];
  }> {
    return request(`/api/activities/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  commitActivity(id: string): Promise<{ activity: KconActivity; kconCalendarEvents: KconCalendarEvent[] }> {
    return request(`/api/activities/${encodeURIComponent(id)}/commit`, { method: 'POST', body: '{}' });
  },

  skipActivity(id: string): Promise<{ activity: KconActivity; kconCalendarEvents: KconCalendarEvent[] }> {
    return request(`/api/activities/${encodeURIComponent(id)}/skip`, { method: 'POST', body: '{}' });
  },

  restoreActivity(id: string): Promise<{ activity: KconActivity; kconCalendarEvents: KconCalendarEvent[] }> {
    return request(`/api/activities/${encodeURIComponent(id)}/restore`, { method: 'POST', body: '{}' });
  },

  registerActivity(id: string): Promise<{ activity: KconActivity; regUrl: string }> {
    return request(`/api/activities/${encodeURIComponent(id)}/register`, { method: 'POST', body: '{}' });
  },

  pushDeadline(id: string): Promise<{ notification: KconNotification }> {
    return request(`/api/activities/${encodeURIComponent(id)}/deadline-push`, { method: 'POST', body: '{}' });
  },

  updateDrl(
    groupId: string,
    body: { score?: number; overrideSuggest?: boolean }
  ): Promise<{
    group: DrlGroup;
    drlGroups: DrlGroup[];
    totalDrlScore: number;
    eligibleActivityIds: string[];
    notification: KconNotification | null;
    kconCalendarEvents: KconCalendarEvent[];
  }> {
    return request(`/api/drl/${encodeURIComponent(groupId)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },

  syncCalendar(body?: {
    mode?: 'ueh' | 'google';
    connected?: boolean;
    accessToken?: string;
    kconCalendarId?: string | null;
    lastError?: string | null;
    personalEvents?: PersonalEvent[];
  }): Promise<{
    auth: AuthState;
    personalEvents: PersonalEvent[];
    activities: KconActivity[];
    kconCalendarEvents: KconCalendarEvent[];
    pushedCount?: number;
    syncedPrimaryCount?: number;
  }> {
    return request('/api/calendar/sync', {
      method: 'POST',
      body: JSON.stringify(body || {}),
    });
  },

  deleteCalendarEvent(id: string): Promise<{
    deletedEventId: string;
    activity: KconActivity | null;
    kconCalendarEvents: KconCalendarEvent[];
  }> {
    return request(`/api/calendar/events/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  actNotification(
    id: string,
    choice: 'yes' | 'no'
  ): Promise<{
    notification: KconNotification;
    activity: KconActivity | null;
    group: DrlGroup | null;
    kconCalendarEvents: KconCalendarEvent[];
  }> {
    return request(`/api/notifications/${encodeURIComponent(id)}/action`, {
      method: 'POST',
      body: JSON.stringify({ choice }),
    });
  },

  getUehProviderStatus(): Promise<UehProviderStatus> {
    return request<UehProviderStatus>('/api/ueh/provider');
  },

  importUehIcs(icsText: string): Promise<{
    importedCount: number;
    personalEvents: PersonalEvent[];
    activities: KconActivity[];
    kconCalendarEvents: KconCalendarEvent[];
  }> {
    return request('/api/ueh/timetable/import-ics', {
      method: 'POST',
      body: JSON.stringify({ icsText }),
    });
  },
};

export function subscribeKconSse(
  onMessage: (eventName: string, payload: unknown) => void,
  onError?: () => void
): () => void {
  if (typeof EventSource === 'undefined') return () => undefined;

  let closed = false;
  const es = new EventSource(`${BASE_URL}/api/events/stream`);
  const events = [
    'connected',
    'activity_created',
    'activity_updated',
    'activity_deleted',
    'notification',
    'notification_resolved',
    'drl_updated',
    'calendar_synced',
    'auth_updated',
    'state_updated',
  ];

  const listeners = events.map((evName) => {
    const handler = (ev: MessageEvent) => {
      try {
        const parsed = ev.data ? JSON.parse(ev.data) : {};
        onMessage(evName, parsed);
      } catch {
        onMessage(evName, {});
      }
    };
    es.addEventListener(evName, handler as EventListener);
    return { evName, handler };
  });

  const handleError = () => {
    if (closed) return;
    closed = true;
    listeners.forEach(({ evName, handler }) => {
      es.removeEventListener(evName, handler as EventListener);
    });
    es.close();
    onError?.();
  };

  es.addEventListener('error', handleError);

  return () => {
    if (closed) return;
    closed = true;
    es.removeEventListener('error', handleError);
    listeners.forEach(({ evName, handler }) => {
      es.removeEventListener(evName, handler as EventListener);
    });
    es.close();
  };
}
