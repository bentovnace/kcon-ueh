import assert from 'node:assert/strict';
import fs from 'node:fs';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { createApp, type KconAppContext } from '../src/app.js';
import type { KconStateSnapshot } from '../src/types/kcon.js';

interface RunningServer {
  ctx: KconAppContext;
  baseUrl: string;
  stop: () => Promise<void>;
}

async function startTestServer(dbPath = ':memory:'): Promise<RunningServer> {
  const ctx = createApp({ dbPath, port: 0, heartbeatIntervalMs: 60_000 });
  const server = await new Promise<ReturnType<typeof ctx.app.listen>>((resolve) => {
    const s = ctx.app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  return {
    ctx,
    baseUrl,
    stop: async () => {
      ctx.close();
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    },
  };
}

async function requestJson<T>(
  baseUrl: string,
  method: string,
  urlPath: string,
  body?: unknown,
): Promise<{ status: number; data: T }> {
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = (await res.json()) as T;
  return { status: res.status, data };
}

test('GET /api/state seeds exact UEH data with zero Demo/Dùng thử strings', async () => {
  const srv = await startTestServer();
  try {
    const { status, data } = await requestJson<KconStateSnapshot>(
      srv.baseUrl,
      'GET',
      '/api/state',
    );
    assert.equal(status, 200);
    assert.equal(data.drlGroups.length, 5);
    assert.equal(data.activities.length, 16);
    assert.equal(data.personalEvents.length, 6);
    assert.equal(data.notifications.length, 4);
    assert.equal(data.totalDrlScore, 83);
    assert.equal(data.kconCalendarEvents.length, 7);
    assert.equal(data.auth.syncStatusText, 'Sẵn sàng đồng bộ Google Calendar UEH');

    const ev0 = data.activities.find((a) => a.id === 'ev0')!;
    assert.equal(ev0.activityCode, '2026_HKC_COB.KQM_00001');
    assert.equal(ev0.semester, '2026 - HKC');
    assert.equal(ev0.unitCode, 'COB.KQM');
    assert.deepEqual(ev0.drsCriteriaCodes, ['2.7.3.2']);

    const evDrs6 = data.activities.find((a) => a.id === 'ev-drs-6')!;
    assert.equal(evDrs6.activityCode, '2026_HKC_Youth_01810_01053');
    assert.deepEqual(evDrs6.greenCampusCodes, ['1.1.1.G', '1.1.3.G']);

    const academic = data.drlGroups.find((g) => g.id === 'academic')!;
    const volunteer = data.drlGroups.find((g) => g.id === 'volunteer')!;
    const skills = data.drlGroups.find((g) => g.id === 'skills')!;
    const union = data.drlGroups.find((g) => g.id === 'union')!;
    const discipline = data.drlGroups.find((g) => g.id === 'discipline')!;

    assert.deepEqual(
      [academic.score, academic.max, academic.done],
      [17, 20, false],
    );
    assert.deepEqual(
      [volunteer.score, volunteer.max, volunteer.done],
      [11, 20, false],
    );
    assert.deepEqual([skills.score, skills.max, skills.done], [20, 20, true]);
    assert.deepEqual([union.score, union.max, union.done], [20, 20, true]);
    assert.deepEqual(
      [discipline.score, discipline.max, discipline.done],
      [15, 15, true],
    );

    const serialized = JSON.stringify(data).toLowerCase();
    assert.equal(serialized.includes('demo'), false);
    assert.equal(serialized.includes('dùng thử'), false);
  } finally {
    await srv.stop();
  }
});

test('Auth endpoints support UEH default, custom .edu, BTC, me, and logout', async () => {
  const srv = await startTestServer();
  try {
    const defaultLogin = await requestJson<{ auth: KconStateSnapshot['auth'] }>(
      srv.baseUrl,
      'POST',
      '/api/auth/ueh',
      {},
    );
    assert.equal(defaultLogin.status, 200);
    assert.equal(defaultLogin.data.auth.isSignedIn, true);
    assert.equal(defaultLogin.data.auth.userEmail, 'minhanh.31241023456@st.ueh.edu.vn');
    assert.equal(defaultLogin.data.auth.userName, 'Minh Anh');
    assert.equal(defaultLogin.data.auth.studentId, '31241023456');

    const gmailLogin = await requestJson<{ auth: KconStateSnapshot['auth'] }>(
      srv.baseUrl,
      'POST',
      '/api/auth/ueh',
      { email: 'someone@gmail.com' },
    );
    assert.equal(gmailLogin.status, 200);
    assert.equal(gmailLogin.data.auth.userEmail, 'someone@gmail.com');

    const invalidLogin = await requestJson<{ error: { code: string } }>(
      srv.baseUrl,
      'POST',
      '/api/auth/ueh',
      { email: 'not-an-email' },
    );
    assert.equal(invalidLogin.status, 400);
    assert.equal(invalidLogin.data.error.code, 'VALIDATION_ERROR');

    const btcLogin = await requestJson<{ auth: KconStateSnapshot['auth'] }>(
      srv.baseUrl,
      'POST',
      '/api/auth/btc',
      { department: 'Ban Học thuật UEH' },
    );
    assert.equal(btcLogin.status, 200);
    assert.equal(btcLogin.data.auth.role, 'btc');
    assert.equal(btcLogin.data.auth.btcDepartment, 'Ban Học thuật UEH');

    const meRes = await requestJson<{ auth: KconStateSnapshot['auth'] }>(
      srv.baseUrl,
      'GET',
      '/api/auth/me',
    );
    assert.equal(meRes.status, 200);
    assert.equal(meRes.data.auth.role, 'btc');

    const logoutRes = await requestJson<{ auth: KconStateSnapshot['auth'] }>(
      srv.baseUrl,
      'POST',
      '/api/auth/logout',
    );
    assert.equal(logoutRes.status, 200);
    assert.equal(logoutRes.data.auth.isSignedIn, false);
    assert.equal(logoutRes.data.auth.syncStatusText, 'Sẵn sàng đồng bộ Google Calendar UEH');
  } finally {
    await srv.stop();
  }
});

test('Activities CRUD, commit/skip/restore/register/deadline-push, and schedule_change notification', async () => {
  const srv = await startTestServer();
  try {
    // 1. Create valid activity
    const createRes = await requestJson<{
      activity: KconStateSnapshot['activities'][number];
      notification: KconStateSnapshot['notifications'][number] | null;
      kconCalendarEvents: KconStateSnapshot['kconCalendarEvents'];
    }>(srv.baseUrl, 'POST', '/api/activities', {
      title: 'KQM BRAND LAB: Workshop Định vị Thương hiệu Gen Z',
      shortTitle: 'Workshop Brand Lab',
      organizer: 'Ban Chuyên môn KQM',
      topic: 'Branding & Gen Z',
      regOpenAt: '2026-12-10T15:00:00+07:00',
      regDeadlineAt: '2026-12-11T20:00:00+07:00',
      eventStartAt: '2026-12-12T14:00:00+07:00',
      durationMinutes: 150,
      location: 'Phòng B1.403',
      regUrl: 'https://forms.gle/kcon-brand-lab-2026',
      description: 'Thực hành xây dựng định vị thương hiệu Gen Z cùng Brand Manager.',
      benefits: '+3đ Học thuật · Bộ Brand Kit mẫu',
      drlGroupId: 'academic',
      drlPoints: 3,
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.data.activity.hasConflict, false);
    assert.ok(createRes.data.notification);
    assert.equal(createRes.data.notification?.type, 'new_open');
    assert.ok(
      createRes.data.kconCalendarEvents.some(
        (e) => e.activityId === createRes.data.activity.id && e.kind === 'reg_open',
      ),
    );

    const newId = createRes.data.activity.id;

    // 2. Commit -> saves event to kconCalendarEvents
    const commitRes = await requestJson<{
      activity: KconStateSnapshot['activities'][number];
      kconCalendarEvents: KconStateSnapshot['kconCalendarEvents'];
    }>(srv.baseUrl, 'POST', `/api/activities/${newId}/commit`);
    assert.equal(commitRes.status, 200);
    assert.equal(commitRes.data.activity.userStatus, 'saved');
    assert.ok(
      commitRes.data.kconCalendarEvents.some(
        (e) => e.activityId === newId && e.kind === 'event',
      ),
    );

    // 3. Edit saved activity schedule -> emits schedule_change 2-button notification
    const editRes = await requestJson<{
      activity: KconStateSnapshot['activities'][number];
      notification: KconStateSnapshot['notifications'][number] | null;
    }>(srv.baseUrl, 'PATCH', `/api/activities/${newId}`, {
      location: 'Hội trường A.116',
      eventStartAt: '2026-12-12T15:00:00+07:00',
    });
    assert.equal(editRes.status, 200);
    assert.equal(editRes.data.activity.location, 'Hội trường A.116');
    assert.ok(editRes.data.activity.previousScheduleText);
    assert.equal(editRes.data.notification?.type, 'schedule_change');

    // 4. Register & deadline push
    const regRes = await requestJson<{
      activity: KconStateSnapshot['activities'][number];
      regUrl: string;
    }>(srv.baseUrl, 'POST', `/api/activities/${newId}/register`);
    assert.equal(regRes.status, 200);
    assert.equal(regRes.data.activity.registeredClicked, true);

    const dlPushRes = await requestJson<{
      notification: KconStateSnapshot['notifications'][number];
    }>(srv.baseUrl, 'POST', `/api/activities/${newId}/deadline-push`);
    assert.equal(dlPushRes.status, 201);
    assert.equal(dlPushRes.data.notification.type, 'deadline');

    // 5. Skip, restore, delete
    const skipRes = await requestJson<{
      activity: KconStateSnapshot['activities'][number];
    }>(srv.baseUrl, 'POST', `/api/activities/${newId}/skip`);
    assert.equal(skipRes.data.activity.userStatus, 'skipped');

    const restoreRes = await requestJson<{
      activity: KconStateSnapshot['activities'][number];
    }>(srv.baseUrl, 'POST', `/api/activities/${newId}/restore`);
    assert.equal(restoreRes.data.activity.userStatus, 'suggested');

    const delRes = await requestJson<{ deletedId: string }>(
      srv.baseUrl,
      'DELETE',
      `/api/activities/${newId}`,
    );
    assert.equal(delRes.status, 200);
    assert.equal(delRes.data.deletedId, newId);
  } finally {
    await srv.stop();
  }
});

test('DRL DRS update caps group, emits drl_cap notification, and filters eligible activities', async () => {
  const srv = await startTestServer();
  try {
    const patchRes = await requestJson<{
      group: KconStateSnapshot['drlGroups'][number];
      totalDrlScore: number;
      eligibleActivityIds: string[];
      notification: KconStateSnapshot['notifications'][number] | null;
      kconCalendarEvents: KconStateSnapshot['kconCalendarEvents'];
    }>(srv.baseUrl, 'PATCH', '/api/drl/academic', { score: 20 });

    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.data.group.done, true);
    assert.equal(patchRes.data.group.pillMeta, 'Đủ ✓');
    assert.equal(patchRes.data.totalDrlScore, 86);
    assert.equal(patchRes.data.notification?.type, 'drl_cap');
    // academic activities (ev0, ev3, ev-drs-10..12) filtered out when academic hits cap
    assert.deepEqual(patchRes.data.eligibleActivityIds, ['ev1', 'ev-drs-6', 'ev-drs-8']);
    assert.equal(
      patchRes.data.kconCalendarEvents.some((e) => e.activityId === 'ev0'),
      false,
    );

    const listEligible = await requestJson<{
      activities: KconStateSnapshot['activities'];
    }>(srv.baseUrl, 'GET', '/api/activities?eligibleOnly=true');
    assert.equal(listEligible.status, 200);
    assert.deepEqual(
      listEligible.data.activities.map((a) => a.id),
      ['ev1', 'ev-drs-8', 'ev-drs-6'],
    );
  } finally {
    await srv.stop();
  }
});

test('Calendar sync recomputes conflicts and deleting calendar event marks activity skipped', async () => {
  const srv = await startTestServer();
  try {
    const syncRes = await requestJson<{
      auth: KconStateSnapshot['auth'];
      activities: KconStateSnapshot['activities'];
    }>(srv.baseUrl, 'POST', '/api/calendar/sync', {
      personalEvents: [
        {
          id: 'pe-custom',
          title: 'Lịch thi giữa kỳ UEH',
          startAt: '2026-12-12T09:00:00+07:00',
          endAt: '2026-12-12T10:30:00+07:00',
        },
      ],
    });
    assert.equal(syncRes.status, 200);
    const ev0 = syncRes.data.activities.find((a) => a.id === 'ev0')!;
    assert.equal(ev0.hasConflict, true);
    assert.match(ev0.conflictSummary, /Lịch thi giữa kỳ UEH/);

    const delCal = await requestJson<{
      deletedEventId: string;
      activity: KconStateSnapshot['activities'][number];
    }>(srv.baseUrl, 'DELETE', '/api/calendar/events/kcon-ev-ev1');
    assert.equal(delCal.status, 200);
    assert.equal(delCal.data.activity.id, 'ev1');
    assert.equal(delCal.data.activity.userStatus, 'skipped');
  } finally {
    await srv.stop();
  }
});

test('Interactive notifications handle yes/no choices across all notification types', async () => {
  const srv = await startTestServer();
  try {
    const openYes = await requestJson<{
      notification: KconStateSnapshot['notifications'][number];
      activity: KconStateSnapshot['activities'][number];
    }>(srv.baseUrl, 'POST', '/api/notifications/notif-open-ev0/action', {
      choice: 'yes',
    });
    assert.equal(openYes.status, 200);
    assert.equal(openYes.data.notification.resolved, 'Đã chốt (+)');
    assert.equal(openYes.data.activity.userStatus, 'saved');

    const schedYes = await requestJson<{
      notification: KconStateSnapshot['notifications'][number];
      activity: KconStateSnapshot['activities'][number];
    }>(srv.baseUrl, 'POST', '/api/notifications/notif-schedule-ev2/action', {
      choice: 'yes',
    });
    assert.equal(schedYes.status, 200);
    assert.equal(schedYes.data.notification.resolved, 'Giữ vẫn tham gia ✓');
    assert.equal(schedYes.data.activity.location, 'Phòng B1.205');
    assert.equal(schedYes.data.activity.userStatus, 'saved');

    const capNo = await requestJson<{
      notification: KconStateSnapshot['notifications'][number];
      group: KconStateSnapshot['drlGroups'][number];
    }>(srv.baseUrl, 'POST', '/api/notifications/notif-cap-skills/action', {
      choice: 'no',
    });
    assert.equal(capNo.status, 200);
    assert.equal(capNo.data.notification.resolved, 'Vẫn nhận gợi ý');
    assert.equal(capNo.data.group.overrideSuggest, true);
  } finally {
    await srv.stop();
  }
});

test('SSE /api/events/stream broadcasts connected, activity_updated, and notification events', async () => {
  const srv = await startTestServer();
  const controller = new AbortController();
  try {
    const res = await fetch(`${srv.baseUrl}/api/events/stream`, {
      signal: controller.signal,
    });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') || '', /text\/event-stream/);

    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    async function waitForEvent(eventName: string): Promise<void> {
      const deadline = Date.now() + 3000;
      while (!buffer.includes(`event: ${eventName}\n`)) {
        if (Date.now() > deadline) {
          throw new Error(`Timed out waiting for SSE event "${eventName}". Buffer:\n${buffer}`);
        }
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
      }
    }

    await waitForEvent('connected');

    await requestJson(srv.baseUrl, 'POST', '/api/activities/ev0/commit');
    await waitForEvent('activity_updated');

    await requestJson(srv.baseUrl, 'POST', '/api/activities/ev0/deadline-push');
    await waitForEvent('notification');
    await waitForEvent('state_updated');
  } finally {
    controller.abort();
    await srv.stop();
  }
});

test('SQLite file persistence retains mutations across restarts', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kcon-db-'));
  const dbFile = path.join(tmpDir, 'kcon.sqlite');
  try {
    const srv1 = await startTestServer(dbFile);
    await requestJson(srv1.baseUrl, 'POST', '/api/activities/ev0/commit');
    await requestJson(srv1.baseUrl, 'PATCH', '/api/drl/volunteer', { score: 20 });
    await srv1.stop();

    const srv2 = await startTestServer(dbFile);
    const { data } = await requestJson<KconStateSnapshot>(
      srv2.baseUrl,
      'GET',
      '/api/state',
    );
    await srv2.stop();

    assert.equal(data.activities.find((a) => a.id === 'ev0')?.userStatus, 'saved');
    assert.equal(data.drlGroups.find((g) => g.id === 'volunteer')?.done, true);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Validation hardening rejects coerced booleans/null/empty/arrays, invalid ISO dates, and malformed JSON', async () => {
  const srv = await startTestServer();
  try {
    // 1. DRL score rejects null, "", true, false, [], NaN, non-plain-object, and invalid overrideSuggest
    for (const invalidBody of [
      { score: null },
      { score: '' },
      { score: '   ' },
      { score: true },
      { score: false },
      { score: [] },
      { score: {} },
      { overrideSuggest: 'yes' },
      [],
    ]) {
      const res = await requestJson<{ error: { code: string } }>(
        srv.baseUrl,
        'PATCH',
        '/api/drl/academic',
        invalidBody,
      );
      assert.equal(res.status, 400, `Expected 400 for DRL body ${JSON.stringify(invalidBody)}`);
      assert.equal(res.data.error.code, 'VALIDATION_ERROR');
    }

    // Confirm score remained untouched at 17
    const stateAfterDrl = await requestJson<KconStateSnapshot>(srv.baseUrl, 'GET', '/api/state');
    assert.equal(
      stateAfterDrl.data.drlGroups.find((g) => g.id === 'academic')?.score,
      17,
    );

    // 2. Activities POST and PATCH reject coerced booleans/null/empty/arrays & non-plain-object JSON
    const validActivity = {
      title: 'KQM VALIDATION TEST',
      organizer: 'Đoàn - Hội KQM',
      topic: 'Kiểm thử',
      regOpenAt: '2026-12-10T15:00:00+07:00',
      regDeadlineAt: '2026-12-11T18:00:00+07:00',
      eventStartAt: '2026-12-12T14:00:00+07:00',
      durationMinutes: 120,
      location: 'Phòng B1.403',
      regUrl: 'https://forms.gle/validation-test',
      description: 'Kiểm tra ràng buộc dữ liệu đầu vào.',
      benefits: '+2đ Học thuật',
      drlGroupId: 'academic',
      drlPoints: 2,
    };

    for (const badAct of [
      [],
      { ...validActivity, drlPoints: true },
      { ...validActivity, drlPoints: null },
      { ...validActivity, drlPoints: '' },
      { ...validActivity, durationMinutes: false },
      { ...validActivity, durationMinutes: [] },
    ]) {
      const res = await requestJson<{ error: { code: string } }>(
        srv.baseUrl,
        'POST',
        '/api/activities',
        badAct,
      );
      assert.equal(res.status, 400, `Expected 400 for POST /api/activities ${JSON.stringify(badAct)}`);
      assert.equal(res.data.error.code, 'VALIDATION_ERROR');
    }

    for (const badPatch of [
      [],
      { drlPoints: true },
      { drlPoints: false },
      { durationMinutes: null },
      { durationMinutes: '' },
    ]) {
      const res = await requestJson<{ error: { code: string } }>(
        srv.baseUrl,
        'PATCH',
        '/api/activities/ev0',
        badPatch,
      );
      assert.equal(res.status, 400, `Expected 400 for PATCH /api/activities/ev0 ${JSON.stringify(badPatch)}`);
      assert.equal(res.data.error.code, 'VALIDATION_ERROR');
    }

    // 3. Calendar sync rejects invalid timestamps, inverted ranges, and non-array personalEvents
    for (const badCal of [
      [],
      { personalEvents: 'not-an-array' },
      {
        personalEvents: [
          {
            title: 'Invalid ISO',
            startAt: 'not-a-date',
            endAt: '2026-12-12T10:00:00+07:00',
          },
        ],
      },
      {
        personalEvents: [
          {
            title: 'Start equals end',
            startAt: '2026-12-12T10:00:00+07:00',
            endAt: '2026-12-12T10:00:00+07:00',
          },
        ],
      },
      {
        personalEvents: [
          {
            title: 'Start after end',
            startAt: '2026-12-12T11:00:00+07:00',
            endAt: '2026-12-12T10:00:00+07:00',
          },
        ],
      },
    ]) {
      const res = await requestJson<{ error: { code: string } }>(
        srv.baseUrl,
        'POST',
        '/api/calendar/sync',
        badCal,
      );
      assert.equal(res.status, 400, `Expected 400 for calendar sync ${JSON.stringify(badCal)}`);
      assert.equal(res.data.error.code, 'VALIDATION_ERROR');
    }

    // 4. Malformed JSON returns 400 JSON error, unknown :id returns 404, invalid choice returns 400
    const badJsonRes = await fetch(`${srv.baseUrl}/api/activities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"title": broken',
    });
    assert.equal(badJsonRes.status, 400);
    const badJsonData = (await badJsonRes.json()) as { error: { code: string } };
    assert.equal(badJsonData.error.code, 'VALIDATION_ERROR');

    const notFoundRes = await requestJson<{ error: { code: string } }>(
      srv.baseUrl,
      'PATCH',
      '/api/activities/does-not-exist',
      { title: 'Updated' },
    );
    assert.equal(notFoundRes.status, 404);
    assert.equal(notFoundRes.data.error.code, 'NOT_FOUND');

    const badChoiceRes = await requestJson<{ error: { code: string } }>(
      srv.baseUrl,
      'POST',
      '/api/notifications/notif-open-ev0/action',
      { choice: 'maybe' },
    );
    assert.equal(badChoiceRes.status, 400);
    assert.equal(badChoiceRes.data.error.code, 'VALIDATION_ERROR');
  } finally {
    await srv.stop();
  }
});

test('UEH DRS 2026 - HKC query filters and activity DRS metadata validation work cleanly', async () => {
  const srv = await startTestServer();
  try {
    const semRes = await requestJson<{ activities: KconStateSnapshot['activities']; total: number }>(
      srv.baseUrl,
      'GET',
      '/api/activities?semester=2026%20-%20HKC',
    );
    assert.equal(semRes.status, 200);
    assert.equal(semRes.data.total, 16);

    const unitRes = await requestJson<{ activities: KconStateSnapshot['activities']; total: number }>(
      srv.baseUrl,
      'GET',
      '/api/activities?unitCode=UEH.DSA',
    );
    assert.equal(unitRes.status, 200);
    assert.deepEqual(
      unitRes.data.activities.map((a) => a.id),
      ['ev-drs-1', 'ev-drs-4', 'ev-drs-9'],
    );

    const statusRes = await requestJson<{ activities: KconStateSnapshot['activities']; total: number }>(
      srv.baseUrl,
      'GET',
      `/api/activities?drsStatus=${encodeURIComponent('Hoàn thành')}`,
    );
    assert.equal(statusRes.status, 200);
    assert.deepEqual(
      statusRes.data.activities.map((a) => a.id),
      ['ev-drs-10'],
    );

    const greenRes = await requestJson<{ activities: KconStateSnapshot['activities']; total: number }>(
      srv.baseUrl,
      'GET',
      '/api/activities?greenCampusOnly=true',
    );
    assert.equal(greenRes.status, 200);
    assert.deepEqual(
      greenRes.data.activities.map((a) => a.id),
      ['ev1', 'ev-drs-6', 'ev-drs-8'],
    );

    const critRes = await requestJson<{ activities: KconStateSnapshot['activities']; total: number }>(
      srv.baseUrl,
      'GET',
      '/api/activities?criteriaCode=1.1.3.G',
    );
    assert.equal(critRes.status, 200);
    assert.deepEqual(
      critRes.data.activities.map((a) => a.id),
      ['ev-drs-6'],
    );

    const searchRes = await requestJson<{ activities: KconStateSnapshot['activities']; total: number }>(
      srv.baseUrl,
      'GET',
      '/api/activities?search=GLogistics',
    );
    assert.equal(searchRes.status, 200);
    assert.deepEqual(
      searchRes.data.activities.map((a) => a.id),
      ['ev-drs-12'],
    );

    const searchByCode = await requestJson<{ activities: KconStateSnapshot['activities']; total: number }>(
      srv.baseUrl,
      'GET',
      '/api/activities?search=01826_01058',
    );
    assert.equal(searchByCode.status, 200);
    assert.deepEqual(
      searchByCode.data.activities.map((a) => a.id),
      ['ev-drs-8'],
    );

    // Validation of optional DRS fields on POST & PATCH
    const badDrsCreate = await requestJson<{ error: { code: string } }>(
      srv.baseUrl,
      'POST',
      '/api/activities',
      {
        title: 'KQM DRS Test',
        organizer: 'Đoàn - Hội KQM',
        topic: 'Test',
        regOpenAt: '2026-12-10T15:00:00+07:00',
        regDeadlineAt: '2026-12-11T18:00:00+07:00',
        eventStartAt: '2026-12-12T14:00:00+07:00',
        durationMinutes: 120,
        location: 'B1.302',
        regUrl: 'https://youth.ueh.edu.vn/test',
        description: 'Kiểm thử trường DRS.',
        benefits: '+2đ Học thuật',
        drlGroupId: 'academic',
        drlPoints: 2,
        drsStatus: 'Trạng thái không hợp lệ',
      },
    );
    assert.equal(badDrsCreate.status, 400);
    assert.equal(badDrsCreate.data.error.code, 'VALIDATION_ERROR');

    const badCriteriaArray = await requestJson<{ error: { code: string } }>(
      srv.baseUrl,
      'PATCH',
      '/api/activities/ev0',
      { drsCriteriaCodes: '2.7.3.2' },
    );
    assert.equal(badCriteriaArray.status, 400);
    assert.equal(badCriteriaArray.data.error.code, 'VALIDATION_ERROR');

    const validDrsCreate = await requestJson<{ activity: KconStateSnapshot['activities'][number] }>(
      srv.baseUrl,
      'POST',
      '/api/activities',
      {
        title: 'KQM ESG GREEN LAB',
        organizer: 'Đoàn - Hội KQM',
        topic: 'Cộng đồng & Xanh',
        regOpenAt: '2026-12-10T15:00:00+07:00',
        regDeadlineAt: '2026-12-11T18:00:00+07:00',
        eventStartAt: '2026-12-12T14:00:00+07:00',
        durationMinutes: 120,
        location: 'B1.302',
        regUrl: 'https://youth.ueh.edu.vn/esg-lab',
        description: 'Thực hành dự án phát triển bền vững tại UEH.',
        benefits: '+2đ Tình nguyện · Green Campus',
        drlGroupId: 'volunteer',
        drlPoints: 2,
        activityCode: '2026_HKC_COB.KQM_00099',
        semester: '2026 - HKC',
        unitCode: 'COB.KQM',
        drsStatus: 'Đã duyệt',
        drsCriteriaCodes: ['3.5.2'],
        greenCampusCodes: ['1.1.1.G'],
      },
    );
    assert.equal(validDrsCreate.status, 201);
    assert.equal(validDrsCreate.data.activity.activityCode, '2026_HKC_COB.KQM_00099');
    assert.deepEqual(validDrsCreate.data.activity.greenCampusCodes, ['1.1.1.G']);
  } finally {
    await srv.stop();
  }
});

test('Legacy SQLite database idempotently migrates DRS columns and backfills 16 activities without duplicates', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kcon-legacy-db-'));
  const dbFile = path.join(tmpDir, 'legacy.sqlite');
  try {
    // Create a legacy-schema SQLite file without the 6 DRS columns or drsCatalogSeeded key
    const legacy = new DatabaseSync(dbFile);
    legacy.exec(`
      CREATE TABLE app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      CREATE TABLE auth_state (
        id INTEGER PRIMARY KEY CHECK (id = 1), mode TEXT NOT NULL, connected INTEGER NOT NULL,
        kcon_calendar_id TEXT, kcon_calendar_name TEXT NOT NULL, last_sync_at TEXT,
        syncing INTEGER NOT NULL, sync_status_text TEXT NOT NULL, last_error TEXT,
        is_signed_in INTEGER NOT NULL, role TEXT NOT NULL, user_name TEXT NOT NULL,
        user_email TEXT NOT NULL, student_id TEXT NOT NULL, btc_department TEXT NOT NULL
      );
      CREATE TABLE drl_groups (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, short_name TEXT NOT NULL,
        score INTEGER NOT NULL, max_score INTEGER NOT NULL, done INTEGER NOT NULL,
        override_suggest INTEGER NOT NULL, color TEXT NOT NULL, pill_meta TEXT NOT NULL,
        sort_order INTEGER NOT NULL
      );
      CREATE TABLE personal_events (
        id TEXT PRIMARY KEY, title TEXT NOT NULL, start_at TEXT NOT NULL,
        end_at TEXT NOT NULL, source TEXT NOT NULL, sort_order INTEGER NOT NULL
      );
      CREATE TABLE activities (
        id TEXT PRIMARY KEY, title TEXT NOT NULL, short_title TEXT NOT NULL,
        organizer TEXT NOT NULL, topic TEXT NOT NULL, published_at TEXT NOT NULL,
        reg_open_at TEXT NOT NULL, reg_deadline_at TEXT NOT NULL, event_start_at TEXT NOT NULL,
        duration_minutes INTEGER NOT NULL, event_end_at TEXT NOT NULL, location TEXT NOT NULL,
        reg_url TEXT NOT NULL, description TEXT NOT NULL, benefits TEXT NOT NULL,
        drl_group_id TEXT NOT NULL, drl_points INTEGER NOT NULL, user_status TEXT NOT NULL,
        registered_clicked INTEGER NOT NULL, has_conflict INTEGER NOT NULL,
        conflict_summary TEXT NOT NULL, gcal_reg_open_event_id TEXT, gcal_event_id TEXT,
        last_synced_sig TEXT, last_synced_reg_open_sig TEXT, previous_schedule_text TEXT,
        sort_order INTEGER NOT NULL
      );
      CREATE TABLE notifications (
        id TEXT PRIMARY KEY, type TEXT NOT NULL, tab_label TEXT NOT NULL,
        activity_id TEXT, group_id TEXT, pending_start_at TEXT, pending_location TEXT,
        dino TEXT NOT NULL, meta TEXT NOT NULL, title TEXT NOT NULL, descr TEXT NOT NULL,
        yes_label TEXT NOT NULL, no_label TEXT NOT NULL, time_label TEXT NOT NULL,
        resolved TEXT, created_at TEXT NOT NULL, sort_order INTEGER NOT NULL
      );
      CREATE TABLE kcon_calendar_events (
        id TEXT PRIMARY KEY, activity_id TEXT NOT NULL, kind TEXT NOT NULL,
        summary TEXT NOT NULL, start_at TEXT NOT NULL, end_at TEXT NOT NULL,
        location TEXT NOT NULL, reminder_text TEXT NOT NULL, source TEXT NOT NULL
      );
      INSERT INTO app_meta (key, value) VALUES ('baseCompletedCount', '5');
      INSERT INTO auth_state VALUES (1, 'ueh', 0, NULL, 'KCON - Cơ hội KQM', NULL, 0, 'Sẵn sàng đồng bộ Google Calendar UEH', NULL, 0, 'student', 'Sinh viên UEH', '', '31241023456', 'Đoàn - Hội KQM');
      INSERT INTO drl_groups VALUES
        ('academic', 'Học thuật & NCKH', 'Học thuật', 17, 20, 0, 0, 'var(--coral)', '17/20đ', 0),
        ('volunteer', 'Tình nguyện & Cộng đồng', 'Tình nguyện', 11, 20, 0, 0, 'var(--emerald)', '11/20đ', 1),
        ('skills', 'Kỹ năng & Hội nhập', 'Kỹ năng', 20, 20, 1, 0, 'var(--periwinkle)', 'Đủ ✓', 2),
        ('union', 'Hoạt động Đoàn - Hội', 'Đoàn - Hội', 20, 20, 1, 0, 'var(--teal)', 'Đủ ✓', 3),
        ('discipline', 'Ý thức & Nội quy', 'Ý thức', 15, 15, 1, 0, 'var(--gold)', 'Đủ ✓', 4);
      INSERT INTO activities VALUES (
        'ev0', 'KQM LEGAL: (A)I DO', 'Talkshow (A)I DO', 'Đoàn - Hội KQM', 'Pháp lý & AI',
        '2026-12-10T12:45:00+07:00', '2026-12-10T08:00:00+07:00', '2026-12-10T18:30:00+07:00',
        '2026-12-12T08:30:00+07:00', 180, '2026-12-12T11:30:00+07:00', 'Hội trường B1.302',
        'https://forms.gle/kcon-aido-2026', 'Mô tả ngắn.', '+3đ Học thuật', 'academic', 3,
        'suggested', 0, 0, 'Trống lịch học', 'kcon-open-ev0', NULL, NULL, NULL, NULL, 0
      );
    `);
    legacy.close();

    // First boot migrates columns, backfills ev0, and inserts ev-drs-1..ev-drs-12
    const srv1 = await startTestServer(dbFile);
    const res1 = await requestJson<KconStateSnapshot>(srv1.baseUrl, 'GET', '/api/state');
    await srv1.stop();

    assert.equal(res1.data.activities.length, 13);
    const ev0Migrated = res1.data.activities.find((a) => a.id === 'ev0')!;
    assert.equal(ev0Migrated.activityCode, '2026_HKC_COB.KQM_00001');
    assert.equal(ev0Migrated.semester, '2026 - HKC');

    // Second boot must remain idempotent (still 13 activities, zero duplicates)
    const srv2 = await startTestServer(dbFile);
    const res2 = await requestJson<KconStateSnapshot>(srv2.baseUrl, 'GET', '/api/state');
    await srv2.stop();
    assert.equal(res2.data.activities.length, 13);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
