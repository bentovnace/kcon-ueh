import {
  AuthState,
  DrlGroup,
  KconActivity,
  KconCalendarEvent,
  IcsImportResult,
  KconNotification,
  KconStateSnapshot,
  PersonalEvent,
  UehProviderStatus,
} from '../types/kcon';

const DEFAULT_API_BASE = 'http://localhost:4000';

export function getApiBaseUrl(): string {
  const inlineUrl =
    typeof process !== 'undefined' && process.env ? process.env.EXPO_PUBLIC_API_URL : undefined;
  if (inlineUrl) {
    return inlineUrl.replace(/\/+$/, '');
  }
  return DEFAULT_API_BASE;
}

export function getApiDocsUrl(): string {
  return `${getApiBaseUrl()}/api/docs`;
}

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  timeoutMs = 3500,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const url = `${getApiBaseUrl()}${path}`;

  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errCode = data?.error?.code || 'HTTP_ERROR';
      const errMsg = data?.error?.message || `Request failed (${res.status})`;
      throw new ApiError(res.status, errCode, errMsg);
    }
    return data as T;
  } finally {
    clearTimeout(timer);
  }
}

export const kconApi = {
  health(): Promise<{ ok: boolean; service: string; port: number; timestamp: string }> {
    return requestJson('/api/health');
  },

  fetchState(): Promise<KconStateSnapshot> {
    return requestJson('/api/state');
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
    return requestJson('/api/auth/ueh', {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    });
  },

  logout(): Promise<{ auth: AuthState; message: string }> {
    return requestJson('/api/auth/logout', { method: 'POST' });
  },

  commitActivity(id: string): Promise<{
    activity: KconActivity;
    kconCalendarEvents: KconCalendarEvent[];
  }> {
    return requestJson(`/api/activities/${encodeURIComponent(id)}/commit`, {
      method: 'POST',
    });
  },

  skipActivity(id: string): Promise<{
    activity: KconActivity;
    kconCalendarEvents: KconCalendarEvent[];
  }> {
    return requestJson(`/api/activities/${encodeURIComponent(id)}/skip`, {
      method: 'POST',
    });
  },

  restoreActivity(id: string): Promise<{
    activity: KconActivity;
    kconCalendarEvents: KconCalendarEvent[];
  }> {
    return requestJson(`/api/activities/${encodeURIComponent(id)}/restore`, {
      method: 'POST',
    });
  },

  registerActivity(id: string): Promise<{
    activity: KconActivity;
    regUrl: string;
  }> {
    return requestJson(`/api/activities/${encodeURIComponent(id)}/register`, {
      method: 'POST',
    });
  },

  updateDrl(
    groupId: string,
    payload: { score?: number; overrideSuggest?: boolean },
  ): Promise<{
    group: DrlGroup;
    drlGroups: DrlGroup[];
    totalDrlScore: number;
    eligibleActivityIds: string[];
    notification: KconNotification | null;
    kconCalendarEvents: KconCalendarEvent[];
  }> {
    return requestJson(`/api/drl/${encodeURIComponent(groupId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  syncCalendar(payload?: {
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
    return requestJson(
      '/api/calendar/sync',
      {
        method: 'POST',
        body: JSON.stringify(payload || {}),
      },
      12000,
    );
  },

  deleteCalendarEvent(id: string): Promise<{
    deletedEventId: string;
    activity: KconActivity | null;
    kconCalendarEvents: KconCalendarEvent[];
  }> {
    return requestJson(`/api/calendar/events/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  getUehProviderStatus(): Promise<UehProviderStatus> {
    return requestJson('/api/ueh/provider');
  },

  importUehIcs(icsText: string): Promise<IcsImportResult> {
    return requestJson(
      '/api/ueh/timetable/import-ics',
      {
        method: 'POST',
        body: JSON.stringify({ icsText }),
      },
      8000,
    );
  },

  resolveNotificationAction(
    id: string,
    choice: 'yes' | 'no',
  ): Promise<{
    notification: KconNotification;
    activity: KconActivity | null;
    group: DrlGroup | null;
    kconCalendarEvents: KconCalendarEvent[];
  }> {
    return requestJson(`/api/notifications/${encodeURIComponent(id)}/action`, {
      method: 'POST',
      body: JSON.stringify({ choice }),
    });
  },
};

export interface SseSubscriptionHandlers {
  onStateEvent: (eventName: string, payload: unknown) => void;
  onConnectionChange?: (online: boolean) => void;
}

export function subscribeKconSse(handlers: SseSubscriptionHandlers): () => void {
  const url = `${getApiBaseUrl()}/api/events/stream`;
  const EventSourceCtor = (globalThis as unknown as { EventSource?: typeof EventSource })
    .EventSource;

  if (typeof EventSourceCtor === 'function') {
    let closed = false;
    let es: EventSource | null = null;
    let listeners: { name: string; fn: (ev: MessageEvent) => void }[] = [];
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const eventNames = [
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

    const cleanupEs = () => {
      if (es) {
        listeners.forEach(({ name, fn }) =>
          es?.removeEventListener(name, fn as EventListener),
        );
        es.close();
        es = null;
        listeners = [];
      }
    };

    const scheduleReconnect = () => {
      if (closed || retryTimer) return;
      retryTimer = setTimeout(() => {
        retryTimer = null;
        void connectIfHealthy();
      }, 15000);
    };

    const connectIfHealthy = async () => {
      if (closed) return;
      try {
        await kconApi.health();
        if (closed) return;
      } catch {
        handlers.onConnectionChange?.(false);
        scheduleReconnect();
        return;
      }

      cleanupEs();
      es = new EventSourceCtor(url);
      listeners = eventNames.map((name) => {
        const fn = (ev: MessageEvent) => {
          try {
            const parsed = ev.data ? JSON.parse(ev.data) : {};
            handlers.onConnectionChange?.(true);
            handlers.onStateEvent(name, parsed);
          } catch {
            // ignore malformed event payload
          }
        };
        es!.addEventListener(name, fn as EventListener);
        return { name, fn };
      });

      es.onerror = () => {
        handlers.onConnectionChange?.(false);
        cleanupEs();
        scheduleReconnect();
      };
    };

    void connectIfHealthy();

    return () => {
      closed = true;
      if (retryTimer) clearTimeout(retryTimer);
      cleanupEs();
    };
  }

  // Native fallback: periodic sync heartbeat when EventSource is not global
  let closed = false;
  const interval = setInterval(async () => {
    if (closed) return;
    try {
      const snapshot = await kconApi.fetchState();
      handlers.onConnectionChange?.(true);
      handlers.onStateEvent('state_updated', { snapshot });
    } catch {
      handlers.onConnectionChange?.(false);
    }
  }, 12000);

  return () => {
    closed = true;
    clearInterval(interval);
  };
}
