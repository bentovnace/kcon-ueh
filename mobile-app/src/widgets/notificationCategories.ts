import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { KconNotification, NotificationType } from '../types/kcon';
import { useKconStore } from '../store/kconStore';

export const KCON_ANDROID_CHANNEL_ID = 'kcon-ueh-alerts';

export const KCON_NOTIFICATION_CATEGORIES: Record<
  NotificationType,
  {
    identifier: string;
    actions: Notifications.NotificationAction[];
  }
> = {
  new_open: {
    identifier: 'KCON_NEW_OPEN',
    actions: [
      {
        identifier: 'KCON_YES',
        buttonTitle: '+ Tham gia',
        options: { opensAppToForeground: true },
      },
      {
        identifier: 'KCON_NO',
        buttonTitle: '− Bỏ qua',
        options: { isDestructive: true, opensAppToForeground: false },
      },
    ],
  },
  deadline: {
    identifier: 'KCON_DEADLINE',
    actions: [
      {
        identifier: 'KCON_YES',
        buttonTitle: 'Đăng ký ngay ↗',
        options: { opensAppToForeground: true },
      },
      {
        identifier: 'KCON_NO',
        buttonTitle: 'Để sau',
        options: { opensAppToForeground: false },
      },
    ],
  },
  schedule_change: {
    identifier: 'KCON_SCHEDULE_CHANGE',
    actions: [
      {
        identifier: 'KCON_YES',
        buttonTitle: 'Giữ vẫn tham gia',
        options: { opensAppToForeground: false },
      },
      {
        identifier: 'KCON_NO',
        buttonTitle: 'Bận rồi',
        options: { isDestructive: true, opensAppToForeground: false },
      },
    ],
  },
  drl_cap: {
    identifier: 'KCON_DRL_CAP',
    actions: [
      {
        identifier: 'KCON_YES',
        buttonTitle: 'Xem bảng ĐRL',
        options: { opensAppToForeground: true },
      },
      {
        identifier: 'KCON_NO',
        buttonTitle: 'Vẫn nhận gợi ý',
        options: { opensAppToForeground: false },
      },
    ],
  },
};

export async function registerKconNotificationCategories(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    for (const cat of Object.values(KCON_NOTIFICATION_CATEGORIES)) {
      await Notifications.setNotificationCategoryAsync(cat.identifier, cat.actions);
    }
  } catch {
    // safe no-op in headless/simulator environments without notification permission
  }
}

export async function configureKconNotifications(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(KCON_ANDROID_CHANNEL_ID, {
        name: 'KCON Cơ hội & Nhắc hạn ĐRL',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 220, 120, 220],
        lightColor: '#f26c38',
        enableVibrate: true,
        showBadge: true,
      });
    }

    const perms = await Notifications.getPermissionsAsync();
    let granted = perms.status === 'granted';
    if (!granted && perms.canAskAgain !== false) {
      const req = await Notifications.requestPermissionsAsync();
      granted = req.status === 'granted';
    }

    await registerKconNotificationCategories();
    return granted;
  } catch {
    return false;
  }
}

export async function dispatchKconLocalNotification(
  notification: KconNotification,
  delaySeconds = 0,
): Promise<string | null> {
  if (Platform.OS === 'web') {
    useKconStore
      .getState()
      .showToast(`[Push Preview] ${notification.title} (${notification.yesLabel} / ${notification.noLabel})`);
    return null;
  }

  const category = KCON_NOTIFICATION_CATEGORIES[notification.type];
  const trigger: Notifications.NotificationTriggerInput | null =
    delaySeconds > 0
      ? {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: Math.max(1, Math.round(delaySeconds)),
          channelId: KCON_ANDROID_CHANNEL_ID,
        }
      : null;

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: notification.title,
      body: notification.desc,
      subtitle: notification.meta,
      sound: true,
      categoryIdentifier: category.identifier,
      color: '#f26c38',
      data: {
        notifId: notification.id,
        activityId: notification.activityId,
        groupId: notification.groupId,
        type: notification.type,
      },
    },
    trigger,
  });

  return id;
}

export async function dispatchAllKconScenarioNotifications(
  notifications: KconNotification[],
): Promise<string[]> {
  const ordered: KconNotification[] = notifications.slice(0, 4);
  if (Platform.OS === 'web') {
    useKconStore
      .getState()
      .showToast(`Đã mô phỏng ${ordered.length} kịch bản Push Notification tương tác`);
    return [];
  }

  const ids: string[] = [];
  for (let i = 0; i < ordered.length; i += 1) {
    const id = await dispatchKconLocalNotification(ordered[i], 1 + i * 3);
    if (id) ids.push(id);
  }
  return ids;
}

export async function handleKconNotificationResponse(
  response: Pick<Notifications.NotificationResponse, 'actionIdentifier' | 'notification'>,
): Promise<void> {
  const data = (response.notification?.request?.content?.data || {}) as {
    notifId?: string;
    activityId?: string | null;
    type?: NotificationType;
  };
  const notifId = data?.notifId;
  if (!notifId) return;

  const store = useKconStore.getState();

  if (response.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER) {
    if (data.type === 'drl_cap') {
      store.openSheet('drl');
    } else if (data.activityId) {
      store.openSheet('detail', data.activityId);
    } else {
      store.openSheet('detail');
    }
    return;
  }

  const choice: 'yes' | 'no' =
    response.actionIdentifier === 'KCON_NO' ? 'no' : 'yes';
  await store.handleNotifAction(notifId, choice);
}

export function attachKconNotificationResponseListener(): () => void {
  if (Platform.OS === 'web') return () => {};
  const sub = Notifications.addNotificationResponseReceivedListener((response) => {
    void handleKconNotificationResponse(response);
  });

  return () => sub.remove();
}
