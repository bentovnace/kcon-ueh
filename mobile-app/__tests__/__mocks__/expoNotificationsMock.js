const AndroidImportance = {
  UNKNOWN: 0,
  UNSPECIFIED: 1,
  NONE: 2,
  MIN: 3,
  LOW: 4,
  DEFAULT: 5,
  HIGH: 6,
  MAX: 7,
};

const SchedulableTriggerInputTypes = {
  CALENDAR: 'calendar',
  DATE: 'date',
  TIME_INTERVAL: 'timeInterval',
  DAILY: 'daily',
  WEEKLY: 'weekly',
  MONTHLY: 'monthly',
  YEARLY: 'yearly',
};

const DEFAULT_ACTION_IDENTIFIER = 'expo.modules.notifications.actions.DEFAULT';

const listeners = new Set();

const mockNotifications = {
  AndroidImportance,
  SchedulableTriggerInputTypes,
  DEFAULT_ACTION_IDENTIFIER,
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => ({})),
  getPermissionsAsync: jest.fn(async () => ({
    status: 'undetermined',
    canAskAgain: true,
    granted: false,
  })),
  requestPermissionsAsync: jest.fn(async () => ({
    status: 'granted',
    canAskAgain: true,
    granted: true,
  })),
  setNotificationCategoryAsync: jest.fn(async () => ({})),
  scheduleNotificationAsync: jest.fn(async () => `notif-id-${Date.now()}`),
  addNotificationResponseReceivedListener: jest.fn((cb) => {
    listeners.add(cb);
    return {
      remove: jest.fn(() => {
        listeners.delete(cb);
      }),
    };
  }),
  __emitResponseForTest: (response) => {
    for (const cb of listeners) {
      cb(response);
    }
  },
  __resetForTest: () => {
    listeners.clear();
    mockNotifications.setNotificationHandler.mockClear();
    mockNotifications.setNotificationChannelAsync.mockClear();
    mockNotifications.getPermissionsAsync.mockClear();
    mockNotifications.requestPermissionsAsync.mockClear();
    mockNotifications.setNotificationCategoryAsync.mockClear();
    mockNotifications.scheduleNotificationAsync.mockClear();
    mockNotifications.addNotificationResponseReceivedListener.mockClear();
  },
};

module.exports = mockNotifications;
