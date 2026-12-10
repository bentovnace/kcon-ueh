import { useKconStore } from '../src/store/kconStore';
import { kconApi } from '../src/services/kconApi';

describe('Zustand Store & API Integration / Offline Resilience', () => {
  beforeEach(() => {
    useKconStore.getState().resetStoreForTest();
    jest.restoreAllMocks();
  });

  test('loginWithUeh falls back gracefully when backend is offline', async () => {
    jest.spyOn(kconApi, 'loginUeh').mockRejectedValueOnce(new Error('Network offline'));

    await useKconStore.getState().loginWithUeh();
    const state = useKconStore.getState();

    expect(state.auth.isSignedIn).toBe(true);
    expect(state.auth.userName).toBe('Minh Anh');
    expect(state.auth.userEmail).toBe('minhanh.31241023456@st.ueh.edu.vn');
  });

  test('commitActivity, skipActivity, and restoreActivity update status and calendar offline', async () => {
    jest.spyOn(kconApi, 'commitActivity').mockRejectedValue(new Error('Offline'));
    jest.spyOn(kconApi, 'skipActivity').mockRejectedValue(new Error('Offline'));
    jest.spyOn(kconApi, 'restoreActivity').mockRejectedValue(new Error('Offline'));

    await useKconStore.getState().commitActivity('ev0');
    let ev0 = useKconStore.getState().activities.find((a) => a.id === 'ev0');
    expect(ev0?.userStatus).toBe('saved');
    expect(
      useKconStore
        .getState()
        .kconCalendarEvents.some((c) => c.activityId === 'ev0' && c.kind === 'event'),
    ).toBe(true);

    await useKconStore.getState().skipActivity('ev0');
    ev0 = useKconStore.getState().activities.find((a) => a.id === 'ev0');
    expect(ev0?.userStatus).toBe('skipped');
    expect(
      useKconStore.getState().kconCalendarEvents.some((c) => c.activityId === 'ev0'),
    ).toBe(false);

    await useKconStore.getState().restoreActivity('ev0');
    ev0 = useKconStore.getState().activities.find((a) => a.id === 'ev0');
    expect(ev0?.userStatus).toBe('suggested');
  });

  test('updateDrlScore caps group, emits notification, and filters suggestions', async () => {
    jest.spyOn(kconApi, 'updateDrl').mockRejectedValue(new Error('Offline'));

    await useKconStore.getState().updateDrlScore('academic', 20);
    const state = useKconStore.getState();
    const academic = state.drlGroups.find((g) => g.id === 'academic');

    expect(academic?.done).toBe(true);
    expect(academic?.pillMeta).toBe('Đủ ✓');
    expect(state.totalDrlScore).toBe(86);
    expect(state.notifications[0]?.type).toBe('drl_cap');
  });

  test('interactive push notification actions (+/- and schedule_change) update state', async () => {
    jest
      .spyOn(kconApi, 'resolveNotificationAction')
      .mockRejectedValue(new Error('Offline'));
    jest.spyOn(kconApi, 'commitActivity').mockRejectedValue(new Error('Offline'));

    await useKconStore.getState().handleNotifAction('notif-open-ev0', 'yes');
    let state = useKconStore.getState();
    expect(state.activities.find((a) => a.id === 'ev0')?.userStatus).toBe('saved');
    expect(state.notifications.find((n) => n.id === 'notif-open-ev0')?.resolved).toBe(
      'Đã chốt (+)',
    );

    await useKconStore.getState().handleNotifAction('notif-schedule-ev2', 'yes');
    state = useKconStore.getState();
    const ev2 = state.activities.find((a) => a.id === 'ev2');
    expect(ev2?.userStatus).toBe('saved');
    expect(ev2?.location).toBe('Phòng B1.205');
  });

  test('applySnapshot hydrates store from live backend payload', async () => {
    const seedState = useKconStore.getState();
    jest.spyOn(kconApi, 'fetchState').mockResolvedValueOnce({
      auth: { ...seedState.auth, isSignedIn: true, userName: 'Sinh viên Live' },
      drlGroups: seedState.drlGroups,
      personalEvents: seedState.personalEvents,
      activities: seedState.activities,
      notifications: seedState.notifications,
      kconCalendarEvents: seedState.kconCalendarEvents,
      totalDrlScore: 83,
      baseCompletedCount: 5,
      referenceNow: seedState.referenceNow,
    });

    await useKconStore.getState().refreshFromBackend();
    const next = useKconStore.getState();
    expect(next.ui.backendOnline).toBe(true);
    expect(next.auth.userName).toBe('Sinh viên Live');
  });
});
