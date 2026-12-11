import assert from 'node:assert/strict';
import fs from 'node:fs';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createApp, type KconAppContext } from '../src/app.js';
import {
  createUehProvider,
  GoogleWorkspaceUehProvider,
  OfficialUehApiProvider,
  parseUehIcsTimetable,
  type UehProvider,
  type UehProviderStatus,
} from '../src/providers/ueh/index.js';
import { runLiveGoogleCalendarSync } from '../src/services/googleCalendarSync.js';
import { AppError } from '../src/services/validation.js';
import type { KconStateSnapshot } from '../src/types/kcon.js';

interface RunningServer {
  ctx: KconAppContext;
  baseUrl: string;
  stop: () => Promise<void>;
}

async function startTestServer(options?: {
  dbPath?: string;
  uehProvider?: UehProvider;
}): Promise<RunningServer> {
  const ctx = createApp({
    dbPath: options?.dbPath ?? ':memory:',
    port: 0,
    heartbeatIntervalMs: 60_000,
    uehProvider: options?.uehProvider,
  });
  const server = await new Promise<ReturnType<typeof ctx.app.listen>>((resolve) => {
    const s = ctx.app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address() as AddressInfo;
  return {
    ctx,
    baseUrl: `http://127.0.0.1:${addr.port}`,
    stop: async () => {
      ctx.close();
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    },
  };
}

test('parseUehIcsTimetable parses unfolded VEVENTs, UTC Z, TZID=Asia/Ho_Chi_Minh, and local timestamps', () => {
  const sampleIcs = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//UEH//Timetable//VI',
    'BEGIN:VEVENT',
    'UID:ueh-class-1@ueh.edu.vn',
    'SUMMARY:Kinh tế Vĩ mô\\, Lớp ',
    ' KQM01',
    'DTSTART:20261212T020000Z',
    'DTEND:20261212T033000Z',
    'LOCATION:Phòng B1.302\\; Cơ sở B',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'UID:ueh-class-2',
    'SUMMARY:Phân tích Kinh doanh',
    'DTSTART;TZID=Asia/Ho_Chi_Minh:20261211T080000',
    'DTEND;TZID=Asia/Ho_Chi_Minh:20261211T103000',
    'LOCATION:Phòng N2.104',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const events = parseUehIcsTimetable(sampleIcs);
  assert.equal(events.length, 2);

  assert.equal(events[0].title, 'Kinh tế Vĩ mô, Lớp KQM01 (Phòng B1.302; Cơ sở B)');
  assert.equal(events[0].startAt, '2026-12-12T09:00:00+07:00');
  assert.equal(events[0].endAt, '2026-12-12T10:30:00+07:00');
  assert.equal(events[0].source, 'ueh');

  assert.equal(events[1].title, 'Phân tích Kinh doanh (Phòng N2.104)');
  assert.equal(events[1].startAt, '2026-12-11T08:00:00+07:00');
  assert.equal(events[1].endAt, '2026-12-11T10:30:00+07:00');
});

test('parseUehIcsTimetable rejects empty, zero-VEVENT, and inverted-range .ics inputs', () => {
  assert.throws(
    () => parseUehIcsTimetable(''),
    (err: unknown) => err instanceof AppError && err.statusCode === 400,
  );

  assert.throws(
    () => parseUehIcsTimetable('BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR'),
    (err: unknown) => err instanceof AppError && err.code === 'VALIDATION_ERROR',
  );

  assert.throws(
    () =>
      parseUehIcsTimetable(
        'BEGIN:VCALENDAR\nBEGIN:VEVENT\nSUMMARY:Bad\nDTSTART:20261212T100000\nDTEND:20261212T090000\nEND:VEVENT\nEND:VCALENDAR',
      ),
    (err: unknown) => err instanceof AppError && err.code === 'VALIDATION_ERROR',
  );
});

test('GoogleWorkspaceUehProvider validates Google OIDC id_token domain, email_verified, and aud', async () => {
  const provider = new GoogleWorkspaceUehProvider({
    googleClientId: 'kcon-client-id.apps.googleusercontent.com',
    fetcher: async (url) => {
      const u = String(url);
      if (u.includes('valid-ueh-token')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            email: 'hoanganh.31241055555@st.ueh.edu.vn',
            email_verified: true,
            name: 'Hoàng Anh',
            aud: 'kcon-client-id.apps.googleusercontent.com',
            hd: 'st.ueh.edu.vn',
          }),
        };
      }
      if (u.includes('gmail-token')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            email: 'student@gmail.com',
            email_verified: true,
            aud: 'kcon-client-id.apps.googleusercontent.com',
          }),
        };
      }
      if (u.includes('wrong-aud-token')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            email: 'minhanh.31241023456@st.ueh.edu.vn',
            email_verified: true,
            aud: 'other-client.apps.googleusercontent.com',
            hd: 'st.ueh.edu.vn',
          }),
        };
      }
      return { ok: false, status: 400, json: async () => ({ error: 'invalid_token' }) };
    },
  });

  const verified = await provider.verifyStudentAuth({ idToken: 'valid-ueh-token' });
  assert.equal(verified.email, 'hoanganh.31241055555@st.ueh.edu.vn');
  assert.equal(verified.studentId, '31241055555');
  assert.equal(verified.userName, 'Hoàng Anh');
  assert.equal(verified.verifiedVia, 'google-oidc');

  const gmailVerified = await provider.verifyStudentAuth({ idToken: 'gmail-token' });
  assert.equal(gmailVerified.email, 'student@gmail.com');

  const strictProvider = new GoogleWorkspaceUehProvider({
    googleClientId: 'kcon-client-id.apps.googleusercontent.com',
    restrictToAcademicDomains: true,
    fetcher: async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        email: 'student@gmail.com',
        email_verified: true,
        aud: 'kcon-client-id.apps.googleusercontent.com',
      }),
    }),
  });
  await assert.rejects(
    () => strictProvider.verifyStudentAuth({ idToken: 'gmail-token' }),
    (err: unknown) => err instanceof AppError && err.code === 'VALIDATION_ERROR',
  );

  await assert.rejects(
    () => provider.verifyStudentAuth({ idToken: 'wrong-aud-token' }),
    (err: unknown) => err instanceof AppError && err.code === 'VALIDATION_ERROR',
  );

  await assert.rejects(
    () => provider.verifyStudentAuth({ idToken: 'bad-token' }),
    (err: unknown) => err instanceof AppError && err.code === 'VALIDATION_ERROR',
  );
});

test('OfficialUehApiProvider returns 501 NOT_CONFIGURED diagnostics via factory', async () => {
  const provider = createUehProvider({ UEH_PROVIDER_MODE: 'official-ueh' });
  assert.ok(provider instanceof OfficialUehApiProvider);
  const status = provider.getStatus();
  assert.equal(status.mode, 'official-ueh');
  assert.equal(status.ready, false);

  await assert.rejects(
    () => provider.verifyStudentAuth({}),
    (err: unknown) =>
      err instanceof AppError && err.statusCode === 501 && err.code === 'NOT_CONFIGURED',
  );
  await assert.rejects(
    () => provider.fetchTimetable({ icsText: 'x' }),
    (err: unknown) =>
      err instanceof AppError && err.statusCode === 501 && err.code === 'NOT_CONFIGURED',
  );
  await assert.rejects(
    () => provider.fetchDrlSnapshot('31241023456'),
    (err: unknown) =>
      err instanceof AppError && err.statusCode === 501 && err.code === 'NOT_CONFIGURED',
  );
});

test('UEH endpoints, .ics timetable import conflict recomputation + SQLite persistence, and OpenAPI/Docs work end-to-end', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kcon-ics-'));
  const dbFile = path.join(tmpDir, 'kcon.sqlite');
  const mockProvider = new GoogleWorkspaceUehProvider({
    googleClientId: 'kcon-web.apps.googleusercontent.com',
    fetcher: async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        email: 'quynhnhu.31241077777@st.ueh.edu.vn',
        email_verified: true,
        name: 'Quỳnh Như',
        aud: 'kcon-web.apps.googleusercontent.com',
        hd: 'st.ueh.edu.vn',
      }),
    }),
  });

  const srv = await startTestServer({ dbPath: dbFile, uehProvider: mockProvider });
  try {
    // 1. GET /api/ueh/provider
    const provRes = await fetch(`${srv.baseUrl}/api/ueh/provider`);
    assert.equal(provRes.status, 200);
    const provData = (await provRes.json()) as UehProviderStatus;
    assert.equal(provData.mode, 'google-workspace');
    assert.equal(provData.ready, true);
    assert.equal(provData.capabilities.icsTimetableImport, true);

    // 2. POST /api/auth/ueh accepts @gmail.com in open testing mode, rejects malformed email, accepts empty default & idToken
    const gmailAuth = await fetch(`${srv.baseUrl}/api/auth/ueh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'user@gmail.com' }),
    });
    assert.equal(gmailAuth.status, 200);

    const badAuth = await fetch(`${srv.baseUrl}/api/auth/ueh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'invalid-email' }),
    });
    assert.equal(badAuth.status, 400);

    const defaultAuth = await fetch(`${srv.baseUrl}/api/auth/ueh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(defaultAuth.status, 200);
    const defaultAuthJson = (await defaultAuth.json()) as { auth: KconStateSnapshot['auth'] };
    assert.equal(defaultAuthJson.auth.userEmail, 'minhanh.31241023456@st.ueh.edu.vn');
    assert.equal(defaultAuthJson.auth.userName, 'Minh Anh');

    const tokenAuth = await fetch(`${srv.baseUrl}/api/auth/ueh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: 'mock-google-id-token' }),
    });
    assert.equal(tokenAuth.status, 200);
    const tokenAuthJson = (await tokenAuth.json()) as { auth: KconStateSnapshot['auth'] };
    assert.equal(tokenAuthJson.auth.userEmail, 'quynhnhu.31241077777@st.ueh.edu.vn');
    assert.equal(tokenAuthJson.auth.studentId, '31241077777');
    assert.equal(tokenAuthJson.auth.userName, 'Quỳnh Như');

    // 2b. POST /api/auth/ueh with OAuth accessToken + calendarConnected + personalEvents
    const oauthLogin = await fetch(`${srv.baseUrl}/api/auth/ueh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        accessToken: 'mock-google-access-token',
        calendarConnected: true,
        personalEvents: [
          {
            id: 'gcal-login-1',
            title: 'Lịch cá nhân Google Calendar',
            startAt: '2026-12-12T09:00:00+07:00',
            endAt: '2026-12-12T10:00:00+07:00',
          },
        ],
      }),
    });
    assert.equal(oauthLogin.status, 200);
    const oauthJson = (await oauthLogin.json()) as {
      auth: KconStateSnapshot['auth'];
      activities: KconStateSnapshot['activities'];
    };
    assert.equal(oauthJson.auth.connected, true);
    assert.equal(oauthJson.auth.mode, 'google');
    assert.equal(oauthJson.auth.userEmail, 'quynhnhu.31241077777@st.ueh.edu.vn');
    assert.equal(oauthJson.activities.find((a) => a.id === 'ev0')?.hasConflict, true);

    // 3. POST /api/ueh/timetable/import-ics invalid -> 400
    const badIcs = await fetch(`${srv.baseUrl}/api/ueh/timetable/import-ics`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ icsText: 'INVALID' }),
    });
    assert.equal(badIcs.status, 400);

    // 4. POST /api/ueh/timetable/import-ics valid overlapping ev0 (2026-12-12T08:30-11:30)
    const icsPayload = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      'UID:ueh-overlap-ev0',
      'SUMMARY:Lịch thi Tài chính Doanh nghiệp',
      'DTSTART;TZID=Asia/Ho_Chi_Minh:20261212T090000',
      'DTEND;TZID=Asia/Ho_Chi_Minh:20261212T103000',
      'LOCATION:B1.201',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const importRes = await fetch(`${srv.baseUrl}/api/ueh/timetable/import-ics`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ icsText: icsPayload }),
    });
    assert.equal(importRes.status, 200);
    const importJson = (await importRes.json()) as {
      importedCount: number;
      personalEvents: KconStateSnapshot['personalEvents'];
      activities: KconStateSnapshot['activities'];
      kconCalendarEvents: KconStateSnapshot['kconCalendarEvents'];
    };
    assert.equal(importJson.importedCount, 1);
    assert.equal(importJson.personalEvents.length, 1);
    const ev0 = importJson.activities.find((a) => a.id === 'ev0')!;
    assert.equal(ev0.hasConflict, true);
    assert.match(ev0.conflictSummary, /Lịch thi Tài chính Doanh nghiệp/);
    // ev0 now conflicts -> removed from suggested reg_open kconCalendarEvents
    assert.equal(
      importJson.kconCalendarEvents.some((e) => e.activityId === 'ev0'),
      false,
    );

    // 5. GET /api/openapi.json & GET /api/docs
    const openApiRes = await fetch(`${srv.baseUrl}/api/openapi.json`);
    assert.equal(openApiRes.status, 200);
    const openApiText = await openApiRes.text();
    const openApiJson = JSON.parse(openApiText) as {
      openapi: string;
      paths: Record<string, unknown>;
    };
    assert.equal(openApiJson.openapi, '3.1.0');
    assert.ok('/api/ueh/provider' in openApiJson.paths);
    assert.ok('/api/ueh/timetable/import-ics' in openApiJson.paths);
    assert.ok('/api/docs' in openApiJson.paths);
    assert.equal(openApiText.toLowerCase().includes('demo'), false);
    assert.equal(openApiText.toLowerCase().includes('dùng thử'), false);

    const docsRes = await fetch(`${srv.baseUrl}/api/docs`);
    assert.equal(docsRes.status, 200);
    assert.match(docsRes.headers.get('content-type') || '', /text\/html/);
    const docsHtml = await docsRes.text();
    assert.match(docsHtml, /\/api\/ueh\/timetable\/import-ics/);
    assert.match(docsHtml, /UehProvider/);
    assert.equal(docsHtml.toLowerCase().includes('demo'), false);
    assert.equal(docsHtml.toLowerCase().includes('dùng thử'), false);

    await srv.stop();

    // 6. Verify SQLite persistence after restart
    const srv2 = await startTestServer({ dbPath: dbFile });
    const stateRes = await fetch(`${srv2.baseUrl}/api/state`);
    const state2 = (await stateRes.json()) as KconStateSnapshot;
    await srv2.stop();
    assert.equal(state2.personalEvents.length, 1);
    assert.equal(state2.activities.find((a) => a.id === 'ev0')?.hasConflict, true);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('runLiveGoogleCalendarSync syncs primary events, deduplicates secondary writes, and reports 403 disabled API', async () => {
  const originalFetch = globalThis.fetch;
  let postedCount = 0;

  try {
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const u = String(input);
      if (u.includes('/calendars/primary/events')) {
        return new Response(
          JSON.stringify({
            items: [
              {
                id: 'primary-1',
                summary: 'Họp CLB Tiếng Anh',
                start: { dateTime: '2026-12-12T14:00:00+07:00' },
                end: { dateTime: '2026-12-12T16:00:00+07:00' },
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (u.includes('/users/me/calendarList')) {
        return new Response(
          JSON.stringify({ items: [{ id: 'cal-kcon-123', summary: 'KCON - Cơ hội KQM' }] }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (u.includes('/calendars/cal-kcon-123/events') && (!init?.method || init.method === 'GET')) {
        return new Response(
          JSON.stringify({
            items: [{ extendedProperties: { private: { kconEventId: 'kcal-existing' } } }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (u.includes('/calendars/cal-kcon-123/events') && init?.method === 'POST') {
        postedCount += 1;
        return new Response(JSON.stringify({ id: `created-${postedCount}` }), { status: 200 });
      }
      return new Response('{}', { status: 404 });
    }) as typeof fetch;

    const okRes = await runLiveGoogleCalendarSync({
      accessToken: 'test-token',
      calendarName: 'KCON - Cơ hội KQM',
      kconEvents: [
        {
          id: 'kcal-existing',
          activityId: 'ev0',
          kind: 'event',
          summary: 'Đã tồn tại',
          startAt: '2026-12-12T08:30:00+07:00',
          endAt: '2026-12-12T11:30:00+07:00',
          location: 'B1.302',
          reminderText: 'Nhắc 1d',
          source: 'google',
        },
        {
          id: 'kcal-new',
          activityId: 'ev1',
          kind: 'reg_open',
          summary: 'Mới cần ghi',
          startAt: '2026-12-13T08:00:00+07:00',
          endAt: '2026-12-13T08:15:00+07:00',
          location: 'Online',
          reminderText: 'Nhắc 1d',
          source: 'google',
        },
      ],
    });

    assert.equal(okRes.error, null);
    assert.equal(okRes.kconCalendarId, 'cal-kcon-123');
    assert.equal(okRes.personalEvents?.length, 1);
    assert.equal(okRes.personalEvents?.[0].title, 'Họp CLB Tiếng Anh');
    assert.equal(okRes.pushedCount, 1);
    assert.equal(postedCount, 1);

    // 403 Google Calendar API disabled check
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          error: { message: 'Google Calendar API has not been used in project 199858851726 before or it is disabled.' },
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } },
      )) as typeof fetch;

    const errRes = await runLiveGoogleCalendarSync({
      accessToken: 'test-token',
      calendarName: 'KCON - Cơ hội KQM',
      kconEvents: [],
    });
    assert.equal(errRes.personalEvents, null);
    assert.match(errRes.error || '', /Google Calendar API chưa được bật/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
