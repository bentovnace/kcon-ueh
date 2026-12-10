import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { NotificationType } from '../types/kcon';
import { useKconStore } from '../store/kconStore';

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

export function attachKconNotificationResponseListener(): () => void {
  if (Platform.OS === 'web') return () => {};
  const sub = Notifications.addNotificationResponseReceivedListener((response) => {
    const data = response.notification.request.content.data as {
      notifId?: string;
    };
    const notifId = data?.notifId;
    if (!notifId) return;

    const choice: 'yes' | 'no' =
      response.actionIdentifier === 'KCON_NO' ? 'no' : 'yes';
    void useKconStore.getState().handleNotifAction(notifId, choice);
  });

  return () => sub.remove();
}
