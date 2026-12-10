import {
  computeConflictsForActivities,
  computeTotalDrlScore,
  formatCountdown,
  getWidgetEligibleActivities,
  isActivityDrlAllowed,
  reconcileOfflineKconCalendar,
  REFERENCE_NOW_ISO,
} from '../src/utils/dateAndSchedule';
import { createSeedState } from '../src/store/seedData';
import { buildR4WidgetBundle } from '../src/widgets/widgetDataProvider';
import { buildWidgetKitTimeline } from '../src/widgets/iosWidgetKitProvider';
import {
  ANDROID_WIDGET_SPECS,
  KconAndroidSlide1Widget,
  KconAndroidSlide3Widget,
  KconAndroidSlide4Widget,
  kconAndroidWidgetTaskHandler,
} from '../src/widgets/androidWidgetTaskHandler';
import { useKconStore } from '../src/store/kconStore';

describe('KCON DRL Cap & Schedule Conflict Engines', () => {
  test('detects schedule conflicts with exact overlap minutes', () => {
    const seed = createSeedState();
    const activities = computeConflictsForActivities(
      seed.activities,
      seed.personalEvents,
    );

    const ev0 = activities.find((a) => a.id === 'ev0');
    const ev2 = activities.find((a) => a.id === 'ev2');

    expect(ev0?.hasConflict).toBe(false);
    expect(ev0?.conflictSummary).toBe('Trống lịch học');

    // ev2 is 18:00-20:30, overlapping pe-t3-2 18:00-18:30 (30m)
    expect(ev2?.hasConflict).toBe(true);
    expect(ev2?.conflictSummary).toContain('Trùng 30p');
  });

  test('DRL cap excludes completed groups from widget eligible list unless overridden', () => {
    const seed = createSeedState();
    // Initially academic (17/20) & volunteer (11/20) are missing, skills (20/20) is done.
    const initialEligible = getWidgetEligibleActivities(
      seed.activities,
      seed.drlGroups,
      REFERENCE_NOW_ISO,
    );
    expect(initialEligible.slice(0, 3).map((a) => a.id)).toEqual(['ev0', 'ev3', 'ev1']);
    // Completed groups (skills/union/discipline) never appear; expired deadline sorts last.
    expect(initialEligible.map((a) => a.id)).toEqual([
      'ev0',
      'ev3',
      'ev1',
      'ev-drs-12',
      'ev-drs-11',
      'ev-drs-8',
      'ev-drs-6',
      'ev-drs-10',
    ]);

    // Cap academic group to 20/20
    const updatedGroups = seed.drlGroups.map((g) =>
      g.id === 'academic' ? { ...g, score: 20, done: true, pillMeta: 'Đủ ✓' } : g,
    );

    const ev0 = seed.activities.find((a) => a.id === 'ev0')!;
    expect(isActivityDrlAllowed(ev0, updatedGroups, false)).toBe(false);
    expect(isActivityDrlAllowed(ev0, updatedGroups, true)).toBe(true);

    const eligibleAfterCap = getWidgetEligibleActivities(
      seed.activities,
      updatedGroups,
      REFERENCE_NOW_ISO,
    );
    expect(eligibleAfterCap.map((a) => a.id)).toEqual(['ev1', 'ev-drs-8', 'ev-drs-6']);
    expect(computeTotalDrlScore(updatedGroups)).toBe(86);
  });

  test('reconciles calendar events for suggested reg_open and saved events only', () => {
    const seed = createSeedState();
    const calEvents = reconcileOfflineKconCalendar(
      seed.activities,
      seed.drlGroups,
      REFERENCE_NOW_ISO,
    );

    // ev0 & ev3 are suggested & eligible -> reg_open; ev1 is saved -> event; ev2 is skipped -> excluded
    expect(calEvents.some((e) => e.activityId === 'ev0' && e.kind === 'reg_open')).toBe(
      true,
    );
    expect(calEvents.some((e) => e.activityId === 'ev1' && e.kind === 'event')).toBe(
      true,
    );
    expect(calEvents.some((e) => e.activityId === 'ev2')).toBe(false);
  });

  test('formats countdown deterministically in UTC+7', () => {
    const seed = createSeedState();
    const ev0 = seed.activities.find((a) => a.id === 'ev0')!;
    const cd = formatCountdown(ev0.regDeadlineAt, REFERENCE_NOW_ISO);
    expect(cd.long).toBe('03h 45m');
    expect(cd.short).toBe('3h45');
    expect(cd.urgent).toBe(true);
    expect(cd.expired).toBe(false);
  });
});

describe('R4 Widget Slides & WidgetKit/Android Specs', () => {
  test('R4 bundle enforces max 3 rows, zero M1-M5 abbreviations, and zero reminder prose', () => {
    const seed = createSeedState();
    const bundle = buildR4WidgetBundle({
      activities: seed.activities,
      drlGroups: seed.drlGroups,
      baseCompletedCount: seed.baseCompletedCount,
      nowIso: REFERENCE_NOW_ISO,
    });

    expect(bundle.slide1.rows.length).toBeLessThanOrEqual(3);
    expect(bundle.slide1.headerStatusPill).toBe('Thiếu 2 nhóm ĐRL');
    expect(bundle.slide2.countdownText).toBe('03h 45m');
    expect(bundle.slide2.drlPills.length).toBeLessThanOrEqual(3);
    expect(bundle.slide3.title).toBe('Talkshow (A)I DO');
    expect(bundle.slide4.activitiesCountText).toBe('6 hoạt động');
    expect(bundle.slide4.scoreSubText).toBe('83 / 100đ ĐRL dự kiến');

    const serialized = JSON.stringify(bundle);
    expect(serialized).not.toMatch(/\bM[1-5]\b/);
    expect(serialized).not.toMatch(/Sắp đóng đơn rồi/i);
    expect(serialized).not.toMatch(/Demo|Dùng thử/i);
  });

  test('iOS WidgetKit timeline and Android AdapterViewFlipper specs align with R4', () => {
    const seed = createSeedState();
    const timeline = buildWidgetKitTimeline({
      activities: seed.activities,
      drlGroups: seed.drlGroups,
      baseCompletedCount: seed.baseCompletedCount,
      nowIso: REFERENCE_NOW_ISO,
    });

    expect(timeline.entries).toHaveLength(4);
    expect(timeline.entries[1].usesNativeTimerStyle).toBe(true);
    expect(timeline.refreshPolicy).toBe('after_15_minutes');
    expect(ANDROID_WIDGET_SPECS.KconCarousel4x2.adapterViewFlipper.flipIntervalMs).toBe(
      4000,
    );
  });

  test('R4 bundle handles empty activities gracefully with zero M1-M5 codes', () => {
    const seed = createSeedState();
    const bundle = buildR4WidgetBundle({
      activities: [],
      drlGroups: seed.drlGroups,
      baseCompletedCount: seed.baseCompletedCount,
      nowIso: REFERENCE_NOW_ISO,
    });

    expect(bundle.slide1.headerTitle).toBe('Hôm nay · 0 hoạt động');
    expect(bundle.slide1.rows).toEqual([]);
    expect(bundle.slide2.countdownText).toBe('Hoàn tất ✓');
    expect(bundle.slide3.title).toBe('Tất cả cơ hội đã được xử lý');
    expect(bundle.compact4x1.countdownShort).toBe('Mở App');
    expect(bundle.compact2x2.countdownLong).toBe('Hoàn tất ✓');

    const emptySlide1 = KconAndroidSlide1Widget({ bundle });
    const emptySlide3 = KconAndroidSlide3Widget({ bundle });
    const emptySlide4 = KconAndroidSlide4Widget({ bundle });
    expect(JSON.stringify(emptySlide1)).toContain('Không có kèo phù hợp hôm nay');
    expect(emptySlide3).toBeTruthy();
    expect(emptySlide4).toBeTruthy();

    const serialized = JSON.stringify(bundle);
    expect(serialized).not.toMatch(/\bM[1-5]\b/);
    expect(serialized).not.toMatch(/Demo|Dùng thử/i);
  });

  test('R4 bundle and Android handler handle all-DRL-completed state across 4 slides', async () => {
    const seed = createSeedState();
    const allDoneGroups = seed.drlGroups.map((g) => ({
      ...g,
      score: g.max,
      done: true,
      pillMeta: 'Đủ ✓',
    }));

    const bundle = buildR4WidgetBundle({
      activities: seed.activities,
      drlGroups: allDoneGroups,
      baseCompletedCount: seed.baseCompletedCount,
      nowIso: REFERENCE_NOW_ISO,
    });

    expect(bundle.slide1.headerStatusPill).toBe('Đủ các nhóm ĐRL ✓');
    expect(bundle.slide1.rows).toEqual([]);
    expect(bundle.slide2.drlPills.every((p) => p.done)).toBe(true);
    expect(bundle.slide4.scoreSubText).toBe('95 / 100đ ĐRL dự kiến');

    const serialized = JSON.stringify(bundle);
    expect(serialized).not.toMatch(/\bM[1-5]\b/);
    expect(serialized).not.toMatch(/Demo|Dùng thử/i);

    const renderedWidgets: unknown[] = [];
    for (let slide = 0; slide < 4; slide++) {
      useKconStore.getState().goSlide(slide);
      await kconAndroidWidgetTaskHandler({
        widgetInfo: { widgetName: 'KconCarousel4x2' },
        renderWidget: (el: unknown) => renderedWidgets.push(el),
      } as never);
    }
    expect(renderedWidgets).toHaveLength(4);
  });
});
