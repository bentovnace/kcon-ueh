import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createSeedActivities,
  createSeedDrlGroups,
  createSeedPersonalEvents,
  DEFAULT_REFERENCE_NOW,
} from '../src/db/seed.js';
import {
  computeConflictsForActivities,
  isActivityEligibleForWidget,
  recomputeDrlGroups,
  reconcileKconCalendar,
} from '../src/services/kconEngine.js';
import {
  AppError,
  deriveStudentProfileFromEmail,
  isValidEduEmail,
  validateCreateActivityInput,
} from '../src/services/validation.js';

test('computeConflictsForActivities detects overlap minutes and non-overlapping slots', () => {
  const activities = createSeedActivities();
  const personalEvents = createSeedPersonalEvents();
  const computed = computeConflictsForActivities(activities, personalEvents);

  const ev0 = computed.find((a) => a.id === 'ev0')!;
  const ev2 = computed.find((a) => a.id === 'ev2')!;

  assert.equal(ev0.hasConflict, false);
  assert.equal(ev0.conflictSummary, 'Trống lịch học');

  assert.equal(ev2.hasConflict, true);
  assert.match(ev2.conflictSummary, /^Trùng 30p: Họp nhóm đồ án KQM/);
});

test('recomputeDrlGroups clamps scores and reports newly capped groups', () => {
  const groups = createSeedDrlGroups();
  const modified = groups.map((g) => (g.id === 'academic' ? { ...g, score: 25 } : g));
  const { groups: recomputed, newlyCappedGroups } = recomputeDrlGroups(modified);

  const academic = recomputed.find((g) => g.id === 'academic')!;
  assert.equal(academic.score, 20);
  assert.equal(academic.done, true);
  assert.equal(academic.pillMeta, 'Đủ ✓');
  assert.equal(newlyCappedGroups.length, 1);
  assert.equal(newlyCappedGroups[0].id, 'academic');
});

test('reconcileKconCalendar syncs reg_open for eligible suggested and event for saved', () => {
  const groups = createSeedDrlGroups();
  const activities = createSeedActivities();
  const { activities: updatedActs, calendarEvents } = reconcileKconCalendar(
    activities,
    groups,
    [],
    DEFAULT_REFERENCE_NOW,
    'ueh',
  );

  // ev0 (suggested, academic 17/20) -> reg_open
  // ev1 (saved, volunteer 11/20) -> event
  // ev2 (skipped) -> none
  // ev3 (suggested, academic 17/20) -> reg_open
  // ev-drs-6 (volunteer 11/20) -> reg_open
  // ev-drs-8 (volunteer 11/20) -> reg_open
  // ev-drs-10 (academic 17/20, deadline closed) -> none
  // ev-drs-11 (academic 17/20) -> reg_open
  // ev-drs-12 (academic 17/20) -> reg_open
  assert.equal(calendarEvents.length, 7);
  assert.ok(calendarEvents.some((e) => e.activityId === 'ev0' && e.kind === 'reg_open'));
  assert.ok(calendarEvents.some((e) => e.activityId === 'ev1' && e.kind === 'event'));
  assert.ok(calendarEvents.some((e) => e.activityId === 'ev3' && e.kind === 'reg_open'));
  assert.ok(calendarEvents.some((e) => e.activityId === 'ev-drs-6' && e.kind === 'reg_open'));
  assert.ok(calendarEvents.some((e) => e.activityId === 'ev-drs-8' && e.kind === 'reg_open'));
  assert.ok(calendarEvents.some((e) => e.activityId === 'ev-drs-11' && e.kind === 'reg_open'));
  assert.ok(calendarEvents.some((e) => e.activityId === 'ev-drs-12' && e.kind === 'reg_open'));
  assert.equal(
    updatedActs.find((a) => a.id === 'ev2')?.gcalEventId,
    null,
  );
  assert.equal(
    isActivityEligibleForWidget(updatedActs.find((a) => a.id === 'ev0')!, groups),
    true,
  );
});

test('email validation and profile derivation work for UEH emails', () => {
  assert.equal(isValidEduEmail('minhanh.31241023456@st.ueh.edu.vn'), true);
  assert.equal(isValidEduEmail('sinhvien@gmail.com'), false);

  const profile = deriveStudentProfileFromEmail('ngocmai.31241088888@st.ueh.edu.vn');
  assert.equal(profile.email, 'ngocmai.31241088888@st.ueh.edu.vn');
  assert.equal(profile.studentId, '31241088888');
  assert.equal(profile.userName, 'Ngocmai');
});

test('validateCreateActivityInput enforces all Blueprint field constraints', () => {
  const validGroups = new Set(['academic', 'volunteer', 'skills', 'union', 'discipline']);
  const basePayload = {
    title: 'KQM BRAND LAB',
    organizer: 'Ban Chuyên môn KQM',
    topic: 'Branding',
    regOpenAt: '2026-12-10T15:00:00+07:00',
    regDeadlineAt: '2026-12-11T18:00:00+07:00',
    eventStartAt: '2026-12-12T14:00:00+07:00',
    durationMinutes: 120,
    location: 'Phòng B1.403',
    regUrl: 'https://forms.gle/test',
    description: 'Workshop định vị thương hiệu.',
    benefits: '+3đ Học thuật',
    drlGroupId: 'academic',
    drlPoints: 3,
  };

  const valid = validateCreateActivityInput(basePayload, validGroups, DEFAULT_REFERENCE_NOW);
  assert.equal(valid.shortTitle, 'KQM BRAND LAB');

  assert.throws(
    () =>
      validateCreateActivityInput(
        { ...basePayload, regUrl: 'ftp://invalid-url' },
        validGroups,
        DEFAULT_REFERENCE_NOW,
      ),
    (err: unknown) => err instanceof AppError && err.code === 'VALIDATION_ERROR',
  );

  assert.throws(
    () =>
      validateCreateActivityInput(
        {
          ...basePayload,
          regOpenAt: '2026-12-12T00:00:00+07:00',
          regDeadlineAt: '2026-12-11T00:00:00+07:00',
        },
        validGroups,
        DEFAULT_REFERENCE_NOW,
      ),
    (err: unknown) => err instanceof AppError && err.statusCode === 400,
  );

  assert.throws(
    () =>
      validateCreateActivityInput(
        { ...basePayload, description: 'a\nb\nc\nd' },
        validGroups,
        DEFAULT_REFERENCE_NOW,
      ),
    (err: unknown) => err instanceof AppError && err.code === 'VALIDATION_ERROR',
  );
});

test('computeConflictsForActivities treats touching boundaries (endA === startB) as non-conflicting', () => {
  const activities = createSeedActivities();
  const ev0 = activities.find((a) => a.id === 'ev0')!; // 08:30 - 11:30
  const boundaryEvents = [
    {
      id: 'pe-before',
      title: 'Ca học trước',
      startAt: '2026-12-12T07:00:00+07:00',
      endAt: ev0.eventStartAt,
      source: 'ueh' as const,
    },
    {
      id: 'pe-after',
      title: 'Ca học sau',
      startAt: ev0.eventEndAt,
      endAt: '2026-12-12T13:00:00+07:00',
      source: 'ueh' as const,
    },
  ];

  const computed = computeConflictsForActivities([ev0], boundaryEvents);
  assert.equal(computed[0].hasConflict, false);
  assert.equal(computed[0].conflictSummary, 'Trống lịch học');
});
