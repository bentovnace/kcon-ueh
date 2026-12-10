import { parseIcsTimetableOffline } from '../src/utils/icsParser';
import { useKconStore } from '../src/store/kconStore';
import { kconApi, getApiDocsUrl } from '../src/services/kconApi';
import { getProviderLabel } from '../src/utils/providerLabel';
import { UehProviderStatus } from '../src/types/kcon';

const ICS = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'BEGIN:VEVENT',
  'UID:abc-1',
  'SUMMARY:Marketing Căn bản',
  'DTSTART;TZID=Asia/Ho_Chi_Minh:20261212T083000',
  'DTEND;TZID=Asia/Ho_Chi_Minh:20261212T100000',
  'LOCATION:B1.402',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:abc-2',
  'SUMMARY:Kinh tế quốc',
  ' tế',
  'DTSTART:20261212T010000Z',
  'DTEND:20261212T030000Z',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:bad',
  'SUMMARY:Sai gio',
  'DTSTART:20261212T100000Z',
  'DTEND:20261212T090000Z',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

const STATUS: UehProviderStatus = {
  mode: 'google-workspace',
  ready: true,
  supportedModes: ['google-workspace', 'official-ueh'],
  allowedDomains: ['st.ueh.edu.vn'],
  googleOidcConfigured: false,
  officialApiConfigured: false,
  capabilities: {
    studentSso: true,
    icsTimetableImport: true,
    liveOfficialTimetableApi: false,
    liveOfficialDrlApi: false,
  },
  diagnostics: 'ok',
};

describe('UEH .ics offline parser', () => {
  test('parses TZID, UTC and unfolded lines; drops inverted ranges', () => {
    const events = parseIcsTimetableOffline(ICS);
    expect(events).toHaveLength(2);
    expect(events[0].startAt).toBe('2026-12-12T08:30:00+07:00');
    expect(events[0].title).toContain('Marketing Căn bản');
    expect(events[0].title).toContain('B1.402');
    // 01:00Z -> 08:00 +07:00; folded SUMMARY joined
    expect(events[1].startAt).toBe('2026-12-12T08:00:00+07:00');
    expect(events[1].title).toBe('Kinh tế quốctế');
  });

  test('returns empty list for garbage input', () => {
    expect(parseIcsTimetableOffline('')).toEqual([]);
    expect(parseIcsTimetableOffline('not an ics')).toEqual([]);
  });
});

describe('UEH provider store actions', () => {
  beforeEach(() => {
    useKconStore.getState().resetStoreForTest();
    jest.restoreAllMocks();
  });

  test('loadUehProviderStatus stores backend status and keeps it when offline', async () => {
    jest.spyOn(kconApi, 'getUehProviderStatus').mockResolvedValueOnce(STATUS);
    await useKconStore.getState().loadUehProviderStatus();
    expect(useKconStore.getState().uehProviderStatus?.mode).toBe('google-workspace');

    jest.spyOn(kconApi, 'getUehProviderStatus').mockRejectedValueOnce(new Error('offline'));
    await useKconStore.getState().loadUehProviderStatus();
    expect(useKconStore.getState().uehProviderStatus?.mode).toBe('google-workspace');
  });

  test('importIcsTimetable uses backend result when online', async () => {
    const s = useKconStore.getState();
    jest.spyOn(kconApi, 'importUehIcs').mockResolvedValueOnce({
      importedCount: 1,
      personalEvents: [
        {
          id: 'x',
          title: 'Lớp X',
          startAt: '2026-12-12T08:30:00+07:00',
          endAt: '2026-12-12T10:00:00+07:00',
          source: 'ueh',
        },
      ],
      activities: s.activities,
      kconCalendarEvents: s.kconCalendarEvents,
    });
    const n = await useKconStore.getState().importIcsTimetable(ICS);
    expect(n).toBe(1);
    expect(useKconStore.getState().personalEvents).toHaveLength(1);
  });

  test('importIcsTimetable falls back offline and recomputes conflicts', async () => {
    jest.spyOn(kconApi, 'importUehIcs').mockRejectedValueOnce(new Error('offline'));
    const n = await useKconStore.getState().importIcsTimetable(ICS);
    const state = useKconStore.getState();
    expect(n).toBe(2);
    expect(state.personalEvents).toHaveLength(2);
    // ev0 runs Sat 12/12 08:30-11:30 and now overlaps the imported class
    const ev0 = state.activities.find((a) => a.id === 'ev0');
    expect(ev0?.hasConflict).toBe(true);
  });

  test('importIcsTimetable does not fall back when backend rejects the file (4xx)', async () => {
    const err = Object.assign(new Error('bad'), { status: 400 });
    jest.spyOn(kconApi, 'importUehIcs').mockRejectedValueOnce(err);
    const before = useKconStore.getState().personalEvents.length;
    const n = await useKconStore.getState().importIcsTimetable(ICS);
    expect(n).toBe(0);
    expect(useKconStore.getState().personalEvents).toHaveLength(before);
  });

  test('provider label and docs url helpers', () => {
    expect(getProviderLabel('google-workspace')).toBe('UEH Workspace');
    expect(getProviderLabel('official-ueh')).toBe('UEH SSO');
    expect(getProviderLabel(undefined)).toBe('UEH Workspace');
    expect(getApiDocsUrl()).toMatch(/\/api\/docs$/);
  });
});
