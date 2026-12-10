import crypto from 'node:crypto';
import { Router } from 'express';
import type { KconService } from '../services/kconService.js';
import { AppError } from '../services/validation.js';
import type { KconCalendarEvent, PersonalEvent } from '../types/kcon.js';

const GOOGLE_OAUTH_SCOPES = [
  'openid',
  'email',
  'profile',
  'https://www.googleapis.com/auth/calendar.readonly',
  'https://www.googleapis.com/auth/calendar.events',
].join(' ');

interface GooglePrimaryEventItem {
  id?: string;
  summary?: string;
  status?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
}

async function fetchGooglePrimaryEventsServer(accessToken: string): Promise<PersonalEvent[]> {
  try {
    const now = Date.now();
    const params = new URLSearchParams({
      timeMin: new Date(now - 7 * 24 * 3600_000).toISOString(),
      timeMax: new Date(now + 21 * 24 * 3600_000).toISOString(),
      singleEvents: 'true',
      orderBy: 'startTime',
      maxResults: '40',
    });
    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );
    if (!res.ok) return [];
    const data = (await res.json()) as { items?: GooglePrimaryEventItem[] };
    const items = Array.isArray(data.items) ? data.items : [];
    return items
      .filter((ev) => ev.status !== 'cancelled' && ev.start && ev.end)
      .map((ev, idx): PersonalEvent | null => {
        const startAt =
          ev.start?.dateTime || (ev.start?.date ? `${ev.start.date}T07:00:00+07:00` : '');
        const endAt =
          ev.end?.dateTime || (ev.end?.date ? `${ev.end.date}T17:00:00+07:00` : '');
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
  } catch {
    return [];
  }
}

async function syncKconSecondaryCalendarServer(
  accessToken: string,
  calendarName: string,
  events: KconCalendarEvent[],
): Promise<void> {
  try {
    const listRes = await fetch('https://www.googleapis.com/calendar/v3/users/me/calendarList', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!listRes.ok) return;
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

    if (!kconCalId) return;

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
        },
      ).catch(() => undefined);
    }
  } catch {
    // non-fatal calendar write best-effort
  }
}

export function createAuthRoutes(service: KconService): Router {
  const router = Router();

  router.get('/google/start', (_req, res, next) => {
    try {
      const clientId = (
        process.env.GOOGLE_OAUTH_CLIENT_ID ||
        process.env.GOOGLE_CLIENT_ID ||
        ''
      ).trim();
      if (!clientId) {
        throw new AppError(500, 'NOT_CONFIGURED', 'Thiếu GOOGLE_OAUTH_CLIENT_ID trên máy chủ.');
      }
      const redirectUri = (
        process.env.GOOGLE_OAUTH_REDIRECT_URI || 'https://kcon-website.onrender.com'
      ).trim();
      const state = `kcon_mobile_${crypto.randomBytes(12).toString('hex')}`;
      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: GOOGLE_OAUTH_SCOPES,
        access_type: 'offline',
        prompt: 'select_account',
        state,
      });
      res.redirect(302, `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
    } catch (err) {
      next(err);
    }
  });

  router.post('/google/exchange', async (req, res, next) => {
    try {
      const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
      if (!code) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu authorization code từ Google OAuth.');
      }

      const clientId = (
        process.env.GOOGLE_OAUTH_CLIENT_ID ||
        process.env.GOOGLE_CLIENT_ID ||
        ''
      ).trim();
      const clientSecret = (
        process.env.GOOGLE_OAUTH_CLIENT_SECRET ||
        process.env.GOOGLE_CLIENT_SECRET ||
        ''
      ).trim();
      if (!clientId || !clientSecret) {
        throw new AppError(
          500,
          'NOT_CONFIGURED',
          'Máy chủ chưa cấu hình đủ GOOGLE_OAUTH_CLIENT_ID / GOOGLE_OAUTH_CLIENT_SECRET.',
        );
      }

      const redirectUri =
        (typeof req.body?.redirectUri === 'string' && req.body.redirectUri.trim()) ||
        process.env.GOOGLE_OAUTH_REDIRECT_URI ||
        'https://kcon-website.onrender.com';

      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }).toString(),
      });

      const tokenJson = (await tokenRes.json().catch(() => ({}))) as {
        access_token?: string;
        error?: string;
        error_description?: string;
      };
      if (!tokenRes.ok || !tokenJson.access_token) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          tokenJson.error_description || tokenJson.error || 'Không thể đổi Google OAuth code.',
        );
      }

      const accessToken = tokenJson.access_token;
      const personalEvents = await fetchGooglePrimaryEventsServer(accessToken);
      const result = await service.loginUeh({
        accessToken,
        calendarConnected: true,
        personalEvents,
      });

      await syncKconSecondaryCalendarServer(
        accessToken,
        result.auth.kconCalendarName || 'KCON — Cơ hội & ĐRL UEH',
        result.kconCalendarEvents ?? [],
      );

      res.json({
        ok: true,
        auth: result.auth,
        syncedEventsCount: personalEvents.length,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/ueh', async (req, res, next) => {
    try {
      const result = await service.loginUeh(req.body === undefined ? {} : req.body);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/btc', (req, res) => {
    res.json(service.loginBtc(req.body === undefined ? {} : req.body));
  });

  router.post('/logout', (_req, res) => {
    res.json(service.logout());
  });

  router.get('/me', (_req, res) => {
    res.json({ auth: service.getAuth() });
  });

  return router;
}
