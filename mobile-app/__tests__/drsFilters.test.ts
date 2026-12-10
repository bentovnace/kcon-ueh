import { createSeedState } from '../src/store/seedData';
import {
  ActivityFilterCriteria,
  filterActivities,
  listUnitCodes,
  matchesSearch,
} from '../src/utils/activityFilters';
import { useKconStore } from '../src/store/kconStore';
import { REFERENCE_NOW_ISO } from '../src/utils/dateAndSchedule';
import { StatusTab } from '../src/types/kcon';

const BASE: ActivityFilterCriteria = {
  drlGroupId: 'all',
  topic: 'all',
  statusTab: 'suggested' as StatusTab,
  includeCompletedDrl: true,
  search: '',
  unitCode: 'all',
  greenCampusOnly: false,
  drsStatus: 'all',
};

describe('DRS 2026 - HKC catalog & filters', () => {
  const seed = createSeedState();

  test('seed keeps ev0-ev3 IDs/schedules and adds 12 DRS activities', () => {
    expect(seed.activities).toHaveLength(16);
    const ev2 = seed.activities.find((a) => a.id === 'ev2')!;
    expect(ev2.hasConflict).toBe(true);
    expect(ev2.eventStartAt).toBe('2026-12-08T18:00:00+07:00');
    expect(seed.activities.find((a) => a.id === 'ev1')?.greenCampusCodes).toEqual(['1.1.1.G']);
    expect(seed.activities.find((a) => a.id === 'ev0')?.activityCode).toBe(
      '2026_HKC_COB.KQM_00001',
    );
    const drs = seed.activities.filter((a) => a.id.startsWith('ev-drs-'));
    expect(drs).toHaveLength(12);
    expect(drs.every((a) => a.semester === '2026 - HKC' && !a.hasConflict)).toBe(true);
    expect(drs.find((a) => a.id === 'ev-drs-10')?.regDeadlineAt).toBe(
      '2026-12-09T23:59:00+07:00',
    );
  });

  test('seed contains no personal data or banned strings', () => {
    const json = JSON.stringify(seed.activities);
    expect(json).not.toMatch(/Demo|Dùng thử/i);
    expect(json).not.toMatch(/csrf|cookie|\b\d{11}\b/i);
  });

  test('search matches title, code, organizer and criteria, ignoring diacritics', () => {
    const hien = seed.activities.find((a) => a.id === 'ev-drs-6')!;
    expect(matchesSearch(hien, 'hien mau')).toBe(true);
    expect(matchesSearch(hien, '01053')).toBe(true);
    expect(matchesSearch(hien, 'sinh vien ueh')).toBe(true);
    expect(matchesSearch(hien, '3.5.2')).toBe(true);
    expect(matchesSearch(hien, '1.1.3.G')).toBe(true);
    expect(matchesSearch(hien, 'khong ton tai')).toBe(false);
  });

  test('filters by unit, green campus, DRS status and search', () => {
    const run = (over: Partial<ActivityFilterCriteria>) =>
      filterActivities(seed.activities, seed.drlGroups, { ...BASE, ...over }, REFERENCE_NOW_ISO);

    // ev1 is saved and ev2 is skipped, so the suggested tab lists 14 of 16.
    expect(run({}).length).toBe(14);
    expect(run({ statusTab: 'saved' }).map((a) => a.id)).toEqual(['ev1']);
    expect(run({ unitCode: 'UEH.DSA' }).map((a) => a.id).sort()).toEqual([
      'ev-drs-1',
      'ev-drs-4',
      'ev-drs-9',
    ]);
    expect(run({ greenCampusOnly: true }).map((a) => a.id).sort()).toEqual([
      'ev-drs-6',
      'ev-drs-8',
    ]);
    expect(
      run({ greenCampusOnly: true, statusTab: 'saved' }).map((a) => a.id),
    ).toEqual(['ev1']);
    expect(run({ drsStatus: 'Hoàn thành' }).map((a) => a.id)).toEqual(['ev-drs-10']);
    expect(run({ search: 'glogistics' }).map((a) => a.id)).toEqual(['ev-drs-12']);
  });

  test('DRL cap still hides completed groups unless includeCompletedDrl', () => {
    const hidden = filterActivities(
      seed.activities,
      seed.drlGroups,
      { ...BASE, includeCompletedDrl: false },
      REFERENCE_NOW_ISO,
    );
    // skills + union groups are complete => their DRS activities are hidden
    expect(hidden.some((a) => a.drlGroupId === 'skills' || a.drlGroupId === 'union')).toBe(false);
    expect(hidden.length).toBe(7);
  });

  test('listUnitCodes returns unique unit codes', () => {
    expect(listUnitCodes(seed.activities).sort()).toEqual(['COB.KQM', 'UEH.DSA', 'Youth']);
  });

  test('store filter actions update and reset filters', () => {
    const st = useKconStore.getState();
    st.resetStoreForTest();
    st.setSearchQuery('hiến máu');
    st.setUnitFilter('Youth');
    st.toggleGreenCampusOnly();
    st.setDrsStatusFilter('Đã duyệt');
    let f = useKconStore.getState().filters;
    expect(f).toMatchObject({
      search: 'hiến máu',
      unitCode: 'Youth',
      greenCampusOnly: true,
      drsStatus: 'Đã duyệt',
    });
    useKconStore.getState().resetActivityFilters();
    f = useKconStore.getState().filters;
    expect(f).toMatchObject({
      search: '',
      unitCode: 'all',
      greenCampusOnly: false,
      drsStatus: 'all',
    });
  });
});
