import crypto from 'node:crypto';
import { Router } from 'express';
import { runLiveGoogleCalendarSync } from '../services/googleCalendarSync.js';
import type { KconService } from '../services/kconService.js';
import { AppError } from '../services/validation.js';

const GOOGLE_OAUTH_SCOPES = [
  'openid',
  'email',
  'profile',
  'https://www.googleapis.com/auth/calendar',
].join(' ');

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
        include_granted_scopes: 'true',
        prompt: 'consent select_account',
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
        refresh_token?: string;
        scope?: string;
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
      const hasCalendarScope = !tokenJson.scope || tokenJson.scope.includes('/auth/calendar');
      service.setGoogleOAuthTokens(accessToken, tokenJson.refresh_token || null);

      const loginResult = await service.loginUeh({
        accessToken,
        calendarConnected: true,
      });

      if (!hasCalendarScope) {
        const missingScopeMsg =
          'Bạn chưa tick ô cấp quyền Google Calendar ở cửa sổ Google (hãy đăng nhập lại và tick chọn quyền Google Calendar).';
        const syncedState = await service.syncCalendar({
          mode: 'google',
          connected: true,
          lastError: missingScopeMsg,
        });
        res.json({
          ok: false,
          auth: syncedState.auth,
          syncedEventsCount: 0,
          pushedCount: 0,
          calendarError: missingScopeMsg,
        });
        return;
      }

      const liveSync = await runLiveGoogleCalendarSync({
        accessToken,
        calendarName: loginResult.auth.kconCalendarName || 'KCON - Cơ hội KQM',
        kconEvents: loginResult.kconCalendarEvents ?? [],
        knownCalendarId: loginResult.auth.kconCalendarId,
      });

      const syncedState = await service.syncCalendar({
        mode: 'google',
        connected: !liveSync.error || Boolean(liveSync.kconCalendarId || liveSync.personalEvents),
        personalEvents: liveSync.personalEvents ?? undefined,
        kconCalendarId: liveSync.kconCalendarId,
        lastError: liveSync.error,
      });

      res.json({
        ok: !liveSync.error,
        auth: syncedState.auth,
        syncedEventsCount: liveSync.personalEvents?.length ?? 0,
        pushedCount: liveSync.pushedCount,
        calendarError: liveSync.error,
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
