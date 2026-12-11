import * as Notifications from 'expo-notifications';
import { requestWidgetUpdate } from 'react-native-android-widget';
import { kconApi } from '../src/services/kconApi';
import { useKconStore } from '../src/store/kconStore';
import {
  attachKconNotificationResponseListener,
  configureKconNotifications,
  dispatchAllKconScenarioNotifications,
  dispatchKconLocalNotification,
  handleKconNotificationResponse,
  KCON_ANDROID_CHANNEL_ID,
  KCON_NOTIFICATION_CATEGORIES,
} from '../src/widgets/notificationCategories';
import {
  ANDROID_WIDGET_SPECS,
  kconAndroidWidgetTaskHandler,
  requestKconAndroidWidgetUpdates,
} from '../src/widgets/androidWidgetTaskHandler';

const notifMock = Notifications as unknown as typeof Notifications & {
  __emitResponseForTest: (resp: unknown) => void;
  __resetForTest: () => void;
};

function makeNotifResponse(
  actionIdentifier: string,
  data: Record<string, unknown>,
): Pick<Notifications.NotificationResponse, 'actionIdentifier' | 'notification'> {
  return {
    actionIdentifier,
    notification: {
      date: Date.now(),
      request: {
        identifier: `req-${String(data.notifId || 'test')}`,
        trigger: null,
        content: {
          title: null,
          subtitle: null,
          body: null,
          badge: null,
          sound: null,
          data,
          categoryIdentifier: null,
        },
      },
    } as unknown as Notifications.NotificationResponse['notification'],
  };
}

describe('Android Interactive Notifications & Home Screen Widgets (All 4 Scenarios)', () => {
  beforeEach(() => {
    useKconStore.getState().resetStoreForTest();
    jest.restoreAllMocks();
    notifMock.__resetForTest();
    (requestWidgetUpdate as jest.Mock).mockClear();

    jest.spyOn(kconApi, 'resolveNotificationAction').mockRejectedValue(new Error('Offline test'));
    jest.spyOn(kconApi, 'commitActivity').mockRejectedValue(new Error('Offline test'));
    jest.spyOn(kconApi, 'skipActivity').mockRejectedValue(new Error('Offline test'));
    jest.spyOn(kconApi, 'registerActivity').mockRejectedValue(new Error('Offline test'));
    jest.spyOn(kconApi, 'updateDrl').mockRejectedValue(new Error('Offline test'));
  });

  test('configureKconNotifications initializes handler, MAX Android channel, permissions, and 4 interactive categories', async () => {
    const granted = await configureKconNotifications();
    expect(granted).toBe(true);

    expect(Notifications.setNotificationHandler).toHaveBeenCalledTimes(1);
    expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith(
      KCON_ANDROID_CHANNEL_ID,
      expect.objectContaining({
        importance: Notifications.AndroidImportance.MAX,
        enableVibrate: true,
        lightColor: '#f26c38',
      }),
    );
    expect(Notifications.getPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);

    expect(Notifications.setNotificationCategoryAsync).toHaveBeenCalledTimes(4);
    expect(Notifications.setNotificationCategoryAsync).toHaveBeenCalledWith(
      KCON_NOTIFICATION_CATEGORIES.new_open.identifier,
      expect.arrayContaining([
        expect.objectContaining({ identifier: 'KCON_YES', buttonTitle: '+ Tham gia' }),
        expect.objectContaining({ identifier: 'KCON_NO', buttonTitle: '− Bỏ qua' }),
      ]),
    );
    expect(Notifications.setNotificationCategoryAsync).toHaveBeenCalledWith(
      KCON_NOTIFICATION_CATEGORIES.deadline.identifier,
      expect.arrayContaining([
        expect.objectContaining({ identifier: 'KCON_YES', buttonTitle: 'Đăng ký ngay ↗' }),
        expect.objectContaining({ identifier: 'KCON_NO', buttonTitle: 'Để sau' }),
      ]),
    );
    expect(Notifications.setNotificationCategoryAsync).toHaveBeenCalledWith(
      KCON_NOTIFICATION_CATEGORIES.schedule_change.identifier,
      expect.arrayContaining([
        expect.objectContaining({ identifier: 'KCON_YES', buttonTitle: 'Giữ vẫn tham gia' }),
        expect.objectContaining({ identifier: 'KCON_NO', buttonTitle: 'Bận rồi' }),
      ]),
    );
    expect(Notifications.setNotificationCategoryAsync).toHaveBeenCalledWith(
      KCON_NOTIFICATION_CATEGORIES.drl_cap.identifier,
      expect.arrayContaining([
        expect.objectContaining({ identifier: 'KCON_YES', buttonTitle: 'Xem bảng ĐRL' }),
        expect.objectContaining({ identifier: 'KCON_NO', buttonTitle: 'Vẫn nhận gợi ý' }),
      ]),
    );
  });

  test('Scenario 1 (new_open): schedules OS push and handles + Tham gia / − Bỏ qua', async () => {
    const notif = useKconStore.getState().notifications.find((n) => n.id === 'notif-open-ev0')!;
    const scheduledId = await dispatchKconLocalNotification(notif, 1);

    expect(scheduledId).toBeTruthy();
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        content: expect.objectContaining({
          title: notif.title,
          body: notif.desc,
          categoryIdentifier: 'KCON_NEW_OPEN',
          data: expect.objectContaining({ notifId: 'notif-open-ev0', activityId: 'ev0' }),
        }),
        trigger: expect.objectContaining({
          seconds: 1,
          channelId: KCON_ANDROID_CHANNEL_ID,
        }),
      }),
    );

    // Action YES -> commits activity & adds KCON calendar event
    await handleKconNotificationResponse(
      makeNotifResponse('KCON_YES', {
        notifId: notif.id,
        activityId: notif.activityId,
        type: notif.type,
      }),
    );

    let state = useKconStore.getState();
    expect(state.activities.find((a) => a.id === 'ev0')?.userStatus).toBe('saved');
    expect(state.kconCalendarEvents.some((e) => e.activityId === 'ev0' && e.kind === 'event')).toBe(
      true,
    );
    expect(state.notifications.find((n) => n.id === 'notif-open-ev0')?.resolved).toBe(
      'Đã chốt (+)',
    );

    // Reset and verify Action NO -> skips activity & removes from calendar
    useKconStore.getState().resetStoreForTest();
    await handleKconNotificationResponse(
      makeNotifResponse('KCON_NO', {
        notifId: notif.id,
        activityId: notif.activityId,
        type: notif.type,
      }),
    );

    state = useKconStore.getState();
    expect(state.activities.find((a) => a.id === 'ev0')?.userStatus).toBe('skipped');
    expect(state.kconCalendarEvents.some((e) => e.activityId === 'ev0')).toBe(false);
    expect(state.notifications.find((n) => n.id === 'notif-open-ev0')?.resolved).toBe(
      'Đã bỏ qua (−)',
    );
  });

  test('Scenario 2 (deadline): handles Đăng ký ngay ↗ and Để sau cleanly', async () => {
    const notif = useKconStore.getState().notifications.find((n) => n.id === 'notif-deadline-ev0')!;
    await dispatchKconLocalNotification(notif);

    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        content: expect.objectContaining({
          categoryIdentifier: 'KCON_DEADLINE',
        }),
        trigger: null,
      }),
    );

    await handleKconNotificationResponse(
      makeNotifResponse('KCON_NO', {
        notifId: notif.id,
        activityId: 'ev0',
        type: 'deadline',
      }),
    );
    expect(
      useKconStore.getState().notifications.find((n) => n.id === 'notif-deadline-ev0')?.resolved,
    ).toBe('Để sau');

    await handleKconNotificationResponse(
      makeNotifResponse('KCON_YES', {
        notifId: notif.id,
        activityId: 'ev0',
        type: 'deadline',
      }),
    );
    const state = useKconStore.getState();
    expect(state.activities.find((a) => a.id === 'ev0')?.registeredClicked).toBe(true);
    expect(state.notifications.find((n) => n.id === 'notif-deadline-ev0')?.resolved).toBe(
      'Đã mở ĐK',
    );
  });

  test('Scenario 3 (schedule_change): updates schedule/location on Giữ vẫn tham gia and skips on Bận rồi', async () => {
    const notif = useKconStore.getState().notifications.find((n) => n.id === 'notif-schedule-ev2')!;
    await handleKconNotificationResponse(
      makeNotifResponse('KCON_YES', {
        notifId: notif.id,
        activityId: 'ev2',
        type: 'schedule_change',
      }),
    );

    let ev2 = useKconStore.getState().activities.find((a) => a.id === 'ev2');
    expect(ev2?.userStatus).toBe('saved');
    expect(ev2?.location).toBe('Phòng B1.205');
    expect(ev2?.eventStartAt).toBe('2026-12-08T18:30:00+07:00');
    expect(
      useKconStore.getState().notifications.find((n) => n.id === 'notif-schedule-ev2')?.resolved,
    ).toBe('Giữ vẫn tham gia ✓');

    await handleKconNotificationResponse(
      makeNotifResponse('KCON_NO', {
        notifId: notif.id,
        activityId: 'ev2',
        type: 'schedule_change',
      }),
    );
    ev2 = useKconStore.getState().activities.find((a) => a.id === 'ev2');
    expect(ev2?.userStatus).toBe('skipped');
    expect(
      useKconStore.getState().notifications.find((n) => n.id === 'notif-schedule-ev2')?.resolved,
    ).toBe('Bận rồi (−)');
  });

  test('Scenario 4 (drl_cap): emits cap notif, opens DRL sheet on YES, overrides suggestion filter on NO', async () => {
    // Reach 20/20 on academic -> emits new drl_cap notification
    await useKconStore.getState().updateDrlScore('academic', 20);
    const emitted = useKconStore.getState().notifications[0];
    expect(emitted.type).toBe('drl_cap');
    expect(emitted.groupId).toBe('academic');

    // Tapping "Vẫn nhận gợi ý" (KCON_NO) enables overrideSuggest
    await handleKconNotificationResponse(
      makeNotifResponse('KCON_NO', {
        notifId: emitted.id,
        activityId: null,
        type: 'drl_cap',
      }),
    );
    const acad = useKconStore.getState().drlGroups.find((g) => g.id === 'academic');
    expect(acad?.overrideSuggest).toBe(true);
    expect(useKconStore.getState().notifications[0].resolved).toBe('Vẫn nhận gợi ý');

    // Tapping "Xem bảng ĐRL" (KCON_YES) opens QuickView on drl tab
    await handleKconNotificationResponse(
      makeNotifResponse('KCON_YES', {
        notifId: emitted.id,
        activityId: null,
        type: 'drl_cap',
      }),
    );
    const ui = useKconStore.getState().ui;
    expect(ui.sheetOpen).toBe(true);
    expect(ui.sheetTab).toBe('drl');
  });

  test('Tapping notification body (DEFAULT_ACTION_IDENTIFIER) opens QuickView detail or DRL tab', async () => {
    const cleanup = attachKconNotificationResponseListener();

    notifMock.__emitResponseForTest(
      makeNotifResponse(Notifications.DEFAULT_ACTION_IDENTIFIER, {
        notifId: 'notif-open-ev0',
        activityId: 'ev0',
        type: 'new_open',
      }),
    );

    await new Promise((r) => setTimeout(r, 10));
    expect(useKconStore.getState().ui.sheetOpen).toBe(true);
    expect(useKconStore.getState().ui.sheetTab).toBe('detail');
    expect(useKconStore.getState().ui.sheetActivityId).toBe('ev0');
    cleanup();
  });

  test('dispatchAllKconScenarioNotifications schedules all 4 scenarios staggered + Android widgets render & update cleanly', async () => {
    const ids = await dispatchAllKconScenarioNotifications(useKconStore.getState().notifications);
    expect(ids).toHaveLength(4);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(4);

    // Render all 3 Android widget types + slide cycle click action
    expect(Object.keys(ANDROID_WIDGET_SPECS)).toEqual([
      'KconCarousel4x2',
      'KconPill4x1',
      'KconMini2x2',
    ]);

    const rendered: unknown[] = [];
    for (const widgetName of ['KconCarousel4x2', 'KconPill4x1', 'KconMini2x2'] as const) {
      await kconAndroidWidgetTaskHandler({
        widgetInfo: {
          widgetName,
          widgetId: 10,
          width: 320,
          height: 180,
          screenInfo: {
            screenHeightDp: 800,
            screenWidthDp: 390,
            density: 3,
            densityDpi: 440,
            fontScale: 1,
          },
        },
        widgetAction: 'WIDGET_UPDATE',
        renderWidget: (el) => rendered.push(el),
      });
    }
    expect(rendered).toHaveLength(3);

    // Cycle slide on click
    const beforeSlide = useKconStore.getState().ui.curSlide;
    await kconAndroidWidgetTaskHandler({
      widgetInfo: {
        widgetName: 'KconCarousel4x2',
        widgetId: 10,
        width: 320,
        height: 180,
        screenInfo: {
          screenHeightDp: 800,
          screenWidthDp: 390,
          density: 3,
          densityDpi: 440,
          fontScale: 1,
        },
      },
      widgetAction: 'WIDGET_CLICK',
      clickAction: 'NEXT_SLIDE',
      renderWidget: (el) => rendered.push(el),
    });
    expect(useKconStore.getState().ui.curSlide).toBe((beforeSlide + 1) % 4);

    // Previous & explicit slide index clicks on 4x2 widget
    await kconAndroidWidgetTaskHandler({
      widgetInfo: {
        widgetName: 'KconCarousel4x2',
        widgetId: 10,
        width: 320,
        height: 180,
        screenInfo: {
          screenHeightDp: 800,
          screenWidthDp: 390,
          density: 3,
          densityDpi: 440,
          fontScale: 1,
        },
      },
      widgetAction: 'WIDGET_CLICK',
      clickAction: 'PREV_SLIDE',
      renderWidget: (el) => rendered.push(el),
    });
    expect(useKconStore.getState().ui.curSlide).toBe(beforeSlide);

    await kconAndroidWidgetTaskHandler({
      widgetInfo: {
        widgetName: 'KconCarousel4x2',
        widgetId: 10,
        width: 320,
        height: 180,
        screenInfo: {
          screenHeightDp: 800,
          screenWidthDp: 390,
          density: 3,
          densityDpi: 440,
          fontScale: 1,
        },
      },
      widgetAction: 'WIDGET_CLICK',
      clickAction: 'SELECT_SLIDE',
      clickActionData: { slideIndex: 3 },
      renderWidget: (el) => rendered.push(el),
    });
    expect(useKconStore.getState().ui.curSlide).toBe(3);

    // Cycle 4x1 & 2x2 compact cards on click
    await kconAndroidWidgetTaskHandler({
      widgetInfo: {
        widgetName: 'KconPill4x1',
        widgetId: 11,
        width: 320,
        height: 80,
        screenInfo: {
          screenHeightDp: 800,
          screenWidthDp: 390,
          density: 3,
          densityDpi: 440,
          fontScale: 1,
        },
      },
      widgetAction: 'WIDGET_CLICK',
      clickAction: 'NEXT_PILL_SLIDE',
      renderWidget: (el) => rendered.push(el),
    });
    await kconAndroidWidgetTaskHandler({
      widgetInfo: {
        widgetName: 'KconMini2x2',
        widgetId: 12,
        width: 160,
        height: 160,
        screenInfo: {
          screenHeightDp: 800,
          screenWidthDp: 390,
          density: 3,
          densityDpi: 440,
          fontScale: 1,
        },
      },
      widgetAction: 'WIDGET_CLICK',
      clickAction: 'NEXT_MINI_SLIDE',
      renderWidget: (el) => rendered.push(el),
    });

    // Programmatic home-screen widget refresh updates all 3 widgets
    await requestKconAndroidWidgetUpdates();
    expect(requestWidgetUpdate).toHaveBeenCalledTimes(3);
  });
});
