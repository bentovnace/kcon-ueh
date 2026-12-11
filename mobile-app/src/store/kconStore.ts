import { create } from 'zustand';
import { syncKconSecondaryCalendarWeb } from '../services/googleOAuthWeb';
import { kconApi, subscribeKconSse } from '../services/kconApi';
import {
  AuthState,
  DrlGroup,
  KconActivity,
  KconCalendarEvent,
  KconNotification,
  KconStateSnapshot,
  MascotId,
  PersonalEvent,
  SheetTab,
  StatusTab,
  ThemeId,
  UehProviderStatus,
} from '../types/kcon';
import { parseIcsTimetableOffline } from '../utils/icsParser';
import {
  addMinutesIso,
  computeConflictsForActivities,
  computeTotalDrlScore,
  formatTimeHM,
  GCAL_CALENDAR_NAME,
  reconcileOfflineKconCalendar,
  REFERENCE_NOW_ISO,
} from '../utils/dateAndSchedule';
import { createSeedState } from './seedData';

export interface KconFilters {
  drlGroupId: string;
  topic: string;
  statusTab: StatusTab;
  includeCompletedDrl: boolean;
  weekOffset: number;
  selectedDayIdx: number;
  search: string;
  unitCode: string;
  greenCampusOnly: boolean;
  drsStatus: string;
}

export interface KconUiState {
  theme: ThemeId;
  activeMascot: MascotId;
  activeNotifId: string;
  curSlide: number;
  autoPlay: boolean;
  sheetOpen: boolean;
  sheetTab: SheetTab;
  sheetActivityId: string | null;
  sheetDayIdx: number;
  calPreviewOpen: boolean;
  backendOnline: boolean;
  initialized: boolean;
  toastMessage: string | null;
}

export interface KconStoreState {
  auth: AuthState;
  drlGroups: DrlGroup[];
  personalEvents: PersonalEvent[];
  activities: KconActivity[];
  notifications: KconNotification[];
  kconCalendarEvents: KconCalendarEvent[];
  totalDrlScore: number;
  baseCompletedCount: number;
  referenceNow: string;
  uehProviderStatus: UehProviderStatus | null;
  filters: KconFilters;
  ui: KconUiState;

  // Actions
  loadUehProviderStatus: () => Promise<void>;
  importIcsTimetable: (icsText: string) => Promise<number>;
  initialize: () => Promise<void>;
  refreshFromBackend: () => Promise<void>;
  startSseSync: () => () => void;
  applySnapshot: (snapshot: KconStateSnapshot) => void;
  loginWithUeh: (email?: string, userName?: string) => Promise<void>;
  loginWithOAuth: (payload: {
    accessToken: string;
    personalEvents: PersonalEvent[];
    calendarError?: string | null;
  }) => Promise<void>;
  logout: () => Promise<void>;
  commitActivity: (id: string) => Promise<void>;
  skipActivity: (id: string) => Promise<void>;
  restoreActivity: (id: string) => Promise<void>;
  registerActivity: (id: string) => Promise<string | null>;
  updateDrlScore: (groupId: string, newScore: number) => Promise<void>;
  toggleDrlOverride: (groupId: string) => Promise<void>;
  syncCalendarNow: () => Promise<void>;
  simulateDeleteCalendarEvent: (calEventId: string) => Promise<void>;
  handleNotifAction: (notifId: string, choice: 'yes' | 'no') => Promise<void>;
  setActiveNotifId: (notifId: string) => void;
  setTheme: (theme: ThemeId) => void;
  setActiveMascot: (mascot: MascotId) => void;
  setStatusTab: (tab: StatusTab) => void;
  setDrlGroupFilter: (groupId: string) => void;
  setTopicFilter: (topic: string) => void;
  toggleIncludeCompletedDrl: () => void;
  setSearchQuery: (query: string) => void;
  setUnitFilter: (unitCode: string) => void;
  toggleGreenCampusOnly: () => void;
  setDrsStatusFilter: (status: string) => void;
  resetActivityFilters: () => void;
  selectDay: (dayIdx: number) => void;
  shiftWeek: (delta: number) => void;
  openSheet: (tab?: SheetTab, activityId?: string | null) => void;
  closeSheet: () => void;
  setSheetTab: (tab: SheetTab) => void;
  setSheetDayIdx: (dayIdx: number) => void;
  goSlide: (idx: number) => void;
  toggleAutoPlay: () => void;
  toggleCalPreview: () => void;
  showToast: (msg: string) => void;
  clearToast: () => void;
  resetStoreForTest: () => void;
}

const seed = createSeedState();

function recomputeLocalState(
  state: Pick<
    KconStoreState,
    'activities' | 'drlGroups' | 'personalEvents' | 'referenceNow'
  >,
) {
  const activities = computeConflictsForActivities(state.activities, state.personalEvents);
  const totalDrlScore = computeTotalDrlScore(state.drlGroups);
  const kconCalendarEvents = reconcileOfflineKconCalendar(
    activities,
    state.drlGroups,
    state.referenceNow,
  );
  return { activities, totalDrlScore, kconCalendarEvents };
}

export const useKconStore = create<KconStoreState>((set, get) => ({
  uehProviderStatus: null,

  loadUehProviderStatus: async () => {
    try {
      const status = await kconApi.getUehProviderStatus();
      set((prev) => ({
        uehProviderStatus: status,
        ui: { ...prev.ui, backendOnline: true },
      }));
    } catch {
      // keep previous provider status when offline
    }
  },

  importIcsTimetable: async (icsText) => {
    const text = String(icsText || '');
    try {
      const res = await kconApi.importUehIcs(text);
      set((prev) => ({
        personalEvents: res.personalEvents,
        activities: res.activities,
        kconCalendarEvents: res.kconCalendarEvents,
        ui: {
          ...prev.ui,
          backendOnline: true,
          toastMessage: `Đã nhập ${res.importedCount} buổi học từ lịch .ics UEH`,
        },
      }));
      return res.importedCount;
    } catch (err) {
      const status = (err as { status?: number } | null)?.status;
      if (typeof status === 'number' && status >= 400 && status < 500) {
        // Backend reachable but rejected the file: do not fall back silently.
        set((prev) => ({
          ui: {
            ...prev.ui,
            toastMessage: 'File .ics không hợp lệ hoặc không có buổi học nào',
          },
        }));
        return 0;
      }
      const events = parseIcsTimetableOffline(text);
      if (events.length === 0) {
        set((prev) => ({
          ui: {
            ...prev.ui,
            toastMessage: 'File .ics không hợp lệ hoặc không có buổi học nào',
          },
        }));
        return 0;
      }
      set((prev) => {
        const computed = recomputeLocalState({
          activities: prev.activities,
          drlGroups: prev.drlGroups,
          personalEvents: events,
          referenceNow: prev.referenceNow,
        });
        return {
          ...computed,
          personalEvents: events,
          ui: {
            ...prev.ui,
            toastMessage: `Đã nhập ${events.length} buổi học từ lịch .ics UEH`,
          },
        };
      });
      return events.length;
    }
  },

  auth: seed.auth,
  drlGroups: seed.drlGroups,
  personalEvents: seed.personalEvents,
  activities: seed.activities,
  notifications: seed.notifications,
  kconCalendarEvents: seed.kconCalendarEvents,
  totalDrlScore: seed.totalDrlScore,
  baseCompletedCount: seed.baseCompletedCount,
  referenceNow: seed.referenceNow,
  filters: {
    drlGroupId: 'all',
    topic: 'all',
    statusTab: 'suggested',
    includeCompletedDrl: false,
    weekOffset: 0,
    selectedDayIdx: 5,
    search: '',
    unitCode: 'all',
    greenCampusOnly: false,
    drsStatus: 'all',
  },
  ui: {
    theme: 'kqm',
    activeMascot: 'auto',
    activeNotifId: seed.notifications[0]?.id || '',
    curSlide: 0,
    autoPlay: true,
    sheetOpen: false,
    sheetTab: 'detail',
    sheetActivityId: 'ev0',
    sheetDayIdx: 5,
    calPreviewOpen: false,
    backendOnline: false,
    initialized: false,
    toastMessage: null,
  },

  applySnapshot: (snapshot) => {
    set((prev) => ({
      auth: snapshot.auth,
      drlGroups: snapshot.drlGroups,
      personalEvents: snapshot.personalEvents,
      activities: snapshot.activities,
      notifications: snapshot.notifications,
      kconCalendarEvents: snapshot.kconCalendarEvents,
      totalDrlScore: snapshot.totalDrlScore,
      baseCompletedCount: snapshot.baseCompletedCount,
      referenceNow: snapshot.referenceNow || prev.referenceNow,
      ui: {
        ...prev.ui,
        backendOnline: true,
        initialized: true,
        activeNotifId:
          snapshot.notifications.some((n) => n.id === prev.ui.activeNotifId)
            ? prev.ui.activeNotifId
            : snapshot.notifications[0]?.id || '',
      },
    }));
  },

  initialize: async () => {
    if (get().ui.initialized) return;
    await get().refreshFromBackend();
    set((prev) => ({ ui: { ...prev.ui, initialized: true } }));
  },

  refreshFromBackend: async () => {
    try {
      const snapshot = await kconApi.fetchState();
      get().applySnapshot(snapshot);
    } catch {
      set((prev) => ({
        ui: { ...prev.ui, backendOnline: false, initialized: true },
      }));
    }
  },

  startSseSync: () => {
    return subscribeKconSse({
      onConnectionChange: (online) => {
        set((prev) => ({ ui: { ...prev.ui, backendOnline: online } }));
      },
      onStateEvent: (_eventName, payload) => {
        const maybeSnapshot = (payload as { snapshot?: KconStateSnapshot })?.snapshot;
        if (maybeSnapshot && maybeSnapshot.activities) {
          get().applySnapshot(maybeSnapshot);
        } else {
          void get().refreshFromBackend();
        }
      },
    });
  },

  loginWithOAuth: async ({ accessToken, personalEvents, calendarError }) => {
    const res = await kconApi.loginUeh({
      accessToken,
      calendarConnected: true,
      lastError: calendarError ?? null,
      personalEvents,
    });
    const nextCalendarEvents = res.kconCalendarEvents ?? get().kconCalendarEvents;
    const secondary = await syncKconSecondaryCalendarWeb(
      accessToken,
      res.auth.kconCalendarName || GCAL_CALENDAR_NAME,
      nextCalendarEvents,
    );
    const errMsg = calendarError || secondary.error;
    if (secondary.kconCalendarId || errMsg) {
      await kconApi
        .syncCalendar({
          mode: 'google',
          connected: true,
          accessToken,
          kconCalendarId: secondary.kconCalendarId,
          lastError: errMsg,
        })
        .catch(() => undefined);
    }
    set((prev) => ({
      auth: {
        ...res.auth,
        kconCalendarId: secondary.kconCalendarId ?? res.auth.kconCalendarId,
        lastError: errMsg,
        syncStatusText: errMsg ? 'Lỗi đồng bộ Google Calendar' : 'Đã kết nối',
      },
      personalEvents: res.personalEvents ?? prev.personalEvents,
      activities: res.activities ?? prev.activities,
      kconCalendarEvents: res.kconCalendarEvents ?? prev.kconCalendarEvents,
      ui: {
        ...prev.ui,
        backendOnline: true,
        toastMessage: errMsg
          ? `⚠ ${errMsg}`
          : `Đã kết nối (${personalEvents.length} sự kiện · +${secondary.pushedCount} lịch phụ)`,
      },
    }));
  },

  loginWithUeh: async (email, userName) => {
    const cleanEmail = email?.trim().toLowerCase() || 'minhanh.31241023456@st.ueh.edu.vn';
    const localPart = cleanEmail.split('@')[0] || 'sinhvien';
    const derivedDigits = localPart.match(/\d{8,14}/)?.[0] || '31241023456';
    const rawName = localPart.replace(/[._-]?\d{8,14}/g, '').replace(/[._-]+/g, ' ').trim();
    const derivedName =
      userName?.trim() ||
      (email
        ? rawName
            .split(/\s+/)
            .filter(Boolean)
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(' ') || 'Sinh viên UEH'
        : 'Minh Anh');
    try {
      const res = await kconApi.loginUeh({ email: cleanEmail, userName: derivedName });
      set((prev) => ({
        auth: res.auth,
        ui: {
          ...prev.ui,
          backendOnline: true,
          toastMessage: `Xin chào ${res.auth.userName} (${res.auth.userEmail})`,
        },
      }));
      await get().refreshFromBackend();
    } catch {
      set((prev) => ({
        auth: {
          ...prev.auth,
          isSignedIn: true,
          role: 'student',
          mode: 'ueh',
          userName: derivedName,
          userEmail: cleanEmail,
          studentId: derivedDigits,
          syncStatusText: `Đã đồng bộ Google Calendar · ${cleanEmail}`,
        },
        ui: {
          ...prev.ui,
          backendOnline: false,
          toastMessage: `Xin chào ${derivedName} (${cleanEmail})`,
        },
      }));
    }
  },

  logout: async () => {
    try {
      const res = await kconApi.logout();
      set((prev) => ({
        auth: res.auth,
        ui: { ...prev.ui, toastMessage: 'Đã đăng xuất khỏi phiên KCON' },
      }));
    } catch {
      set((prev) => ({
        auth: {
          ...prev.auth,
          isSignedIn: false,
          connected: false,
          userName: 'Sinh viên UEH',
          userEmail: '',
          syncStatusText: 'Sẵn sàng đồng bộ Google Calendar UEH',
        },
        ui: { ...prev.ui, toastMessage: 'Đã đăng xuất khỏi phiên KCON' },
      }));
    }
  },

  commitActivity: async (id) => {
    const target = get().activities.find((a) => a.id === id);
    if (!target) return;

    set((prev) => {
      const nextActs = prev.activities.map((a) =>
        a.id === id ? { ...a, userStatus: 'saved' as const } : a,
      );
      const computed = recomputeLocalState({
        activities: nextActs,
        drlGroups: prev.drlGroups,
        personalEvents: prev.personalEvents,
        referenceNow: prev.referenceNow,
      });
      return {
        ...computed,
        ui: {
          ...prev.ui,
          toastMessage: `Đã chốt "${target.shortTitle}" vào lịch "${GCAL_CALENDAR_NAME}"`,
        },
      };
    });

    try {
      const res = await kconApi.commitActivity(id);
      set((prev) => ({
        activities: prev.activities.map((a) => (a.id === id ? res.activity : a)),
        kconCalendarEvents: res.kconCalendarEvents,
        ui: { ...prev.ui, backendOnline: true },
      }));
    } catch {
      // keep optimistic local state for offline resilience
    }
  },

  skipActivity: async (id) => {
    const target = get().activities.find((a) => a.id === id);
    if (!target) return;

    set((prev) => {
      const nextActs = prev.activities.map((a) =>
        a.id === id
          ? { ...a, userStatus: 'skipped' as const, gcalEventId: null, gcalRegOpenEventId: null }
          : a,
      );
      const computed = recomputeLocalState({
        activities: nextActs,
        drlGroups: prev.drlGroups,
        personalEvents: prev.personalEvents,
        referenceNow: prev.referenceNow,
      });
      return {
        ...computed,
        ui: {
          ...prev.ui,
          toastMessage: `Đã chuyển "${target.shortTitle}" sang Đã bỏ qua`,
        },
      };
    });

    try {
      const res = await kconApi.skipActivity(id);
      set((prev) => ({
        activities: prev.activities.map((a) => (a.id === id ? res.activity : a)),
        kconCalendarEvents: res.kconCalendarEvents,
        ui: { ...prev.ui, backendOnline: true },
      }));
    } catch {
      // keep optimistic local state
    }
  },

  restoreActivity: async (id) => {
    const target = get().activities.find((a) => a.id === id);
    if (!target) return;

    set((prev) => {
      const nextActs = prev.activities.map((a) =>
        a.id === id ? { ...a, userStatus: 'suggested' as const } : a,
      );
      const computed = recomputeLocalState({
        activities: nextActs,
        drlGroups: prev.drlGroups,
        personalEvents: prev.personalEvents,
        referenceNow: prev.referenceNow,
      });
      return {
        ...computed,
        ui: {
          ...prev.ui,
          toastMessage: `Đã khôi phục "${target.shortTitle}" về Gợi ý`,
        },
      };
    });

    try {
      const res = await kconApi.restoreActivity(id);
      set((prev) => ({
        activities: prev.activities.map((a) => (a.id === id ? res.activity : a)),
        kconCalendarEvents: res.kconCalendarEvents,
        ui: { ...prev.ui, backendOnline: true },
      }));
    } catch {
      // keep optimistic local state
    }
  },

  registerActivity: async (id) => {
    const target = get().activities.find((a) => a.id === id);
    if (!target) return null;

    set((prev) => ({
      activities: prev.activities.map((a) =>
        a.id === id ? { ...a, registeredClicked: true } : a,
      ),
      ui: {
        ...prev.ui,
        toastMessage: `Đã mở Form đăng ký: ${target.shortTitle}`,
      },
    }));

    try {
      const res = await kconApi.registerActivity(id);
      set((prev) => ({
        activities: prev.activities.map((a) => (a.id === id ? res.activity : a)),
        ui: { ...prev.ui, backendOnline: true },
      }));
      return res.regUrl;
    } catch {
      return target.regUrl;
    }
  },

  updateDrlScore: async (groupId, newScore) => {
    const currentGroup = get().drlGroups.find((g) => g.id === groupId);
    if (!currentGroup) return;

    const clamped = Math.max(0, Math.min(currentGroup.max, Number(newScore || 0)));
    const prevDone = currentGroup.done;
    const nextDone = clamped >= currentGroup.max;

    set((prev) => {
      const nextGroups = prev.drlGroups.map((g) =>
        g.id === groupId
          ? {
              ...g,
              score: clamped,
              done: nextDone,
              pillMeta: nextDone ? 'Đủ ✓' : `${clamped}/${g.max}đ`,
            }
          : g,
      );

      let nextNotifs = prev.notifications;
      if (!prevDone && nextDone) {
        const capNotif: KconNotification = {
          id: `notif-cap-${groupId}-${Date.now()}`,
          type: 'drl_cap',
          tabLabel: `Đủ ${currentGroup.shortName}`,
          activityId: null,
          groupId,
          pendingStartAt: null,
          pendingLocation: null,
          dino: 'dino-celebrate',
          meta: 'KCON · Tiến độ ĐRL trên DRS',
          title: `Chúc mừng! Bạn đã đủ điểm nhóm ${currentGroup.name} ✓`,
          desc: `KCON tạm ngưng gợi ý hoạt động nhóm ${currentGroup.name} để bạn tập trung các mục còn thiếu.`,
          yesLabel: 'Xem bảng ĐRL',
          noLabel: 'Vẫn nhận gợi ý',
          timeLabel: 'vừa xong',
          resolved: null,
          createdAt: prev.referenceNow,
        };
        nextNotifs = [capNotif, ...prev.notifications].slice(0, 8);
      }

      const computed = recomputeLocalState({
        activities: prev.activities,
        drlGroups: nextGroups,
        personalEvents: prev.personalEvents,
        referenceNow: prev.referenceNow,
      });

      return {
        ...computed,
        drlGroups: nextGroups,
        notifications: nextNotifs,
        ui: {
          ...prev.ui,
          activeNotifId:
            !prevDone && nextDone ? nextNotifs[0].id : prev.ui.activeNotifId,
          toastMessage: nextDone
            ? `Đã đủ điểm nhóm ${currentGroup.shortName}! Ngưng gợi ý tự động.`
            : prev.ui.toastMessage,
        },
      };
    });

    try {
      const res = await kconApi.updateDrl(groupId, { score: clamped });
      set((prev) => ({
        drlGroups: res.drlGroups,
        totalDrlScore: res.totalDrlScore,
        kconCalendarEvents: res.kconCalendarEvents,
        notifications: res.notification
          ? [res.notification, ...prev.notifications.filter((n) => n.id !== res.notification!.id)].slice(0, 8)
          : prev.notifications,
        ui: { ...prev.ui, backendOnline: true },
      }));
    } catch {
      // offline state already updated
    }
  },

  toggleDrlOverride: async (groupId) => {
    const currentGroup = get().drlGroups.find((g) => g.id === groupId);
    if (!currentGroup) return;
    const nextOverride = !currentGroup.overrideSuggest;

    set((prev) => {
      const nextGroups = prev.drlGroups.map((g) =>
        g.id === groupId ? { ...g, overrideSuggest: nextOverride } : g,
      );
      const computed = recomputeLocalState({
        activities: prev.activities,
        drlGroups: nextGroups,
        personalEvents: prev.personalEvents,
        referenceNow: prev.referenceNow,
      });
      return {
        ...computed,
        drlGroups: nextGroups,
        ui: {
          ...prev.ui,
          toastMessage: nextOverride
            ? `Đã bật lại gợi ý cho nhóm ${currentGroup.name}`
            : `Đã tạm ẩn gợi ý nhóm ${currentGroup.name}`,
        },
      };
    });

    try {
      const res = await kconApi.updateDrl(groupId, { overrideSuggest: nextOverride });
      set((prev) => ({
        drlGroups: res.drlGroups,
        totalDrlScore: res.totalDrlScore,
        kconCalendarEvents: res.kconCalendarEvents,
        ui: { ...prev.ui, backendOnline: true },
      }));
    } catch {
      // offline state already updated
    }
  },

  syncCalendarNow: async () => {
    set((prev) => ({
      auth: { ...prev.auth, syncing: true },
    }));

    try {
      const res = await kconApi.syncCalendar({ connected: true });
      const errMsg = res.auth.lastError;
      set((prev) => ({
        auth: res.auth,
        personalEvents: res.personalEvents,
        activities: res.activities,
        kconCalendarEvents: res.kconCalendarEvents,
        ui: {
          ...prev.ui,
          backendOnline: true,
          toastMessage: errMsg
            ? `⚠ ${errMsg}`
            : `Đã đồng bộ (${res.syncedPrimaryCount ?? res.personalEvents.length} sự kiện${
                typeof res.pushedCount === 'number' && res.pushedCount > 0
                  ? ` · +${res.pushedCount} lịch phụ`
                  : ''
              })`,
        },
      }));
    } catch {
      set((prev) => {
        const computed = recomputeLocalState({
          activities: prev.activities,
          drlGroups: prev.drlGroups,
          personalEvents: prev.personalEvents,
          referenceNow: prev.referenceNow,
        });
        return {
          ...computed,
          auth: {
            ...prev.auth,
            syncing: false,
            connected: true,
            lastSyncAt: REFERENCE_NOW_ISO,
            syncStatusText: 'Đã kết nối',
          },
          ui: {
            ...prev.ui,
            toastMessage: 'Đã đồng bộ',
          },
        };
      });
    }
  },

  simulateDeleteCalendarEvent: async (calEventId) => {
    const ce = get().kconCalendarEvents.find((c) => c.id === calEventId);
    if (!ce) return;

    set((prev) => {
      const nextActs = prev.activities.map((a) =>
        a.id === ce.activityId
          ? { ...a, userStatus: 'skipped' as const, gcalEventId: null, gcalRegOpenEventId: null }
          : a,
      );
      const computed = recomputeLocalState({
        activities: nextActs,
        drlGroups: prev.drlGroups,
        personalEvents: prev.personalEvents,
        referenceNow: prev.referenceNow,
      });
      return {
        ...computed,
        ui: {
          ...prev.ui,
          toastMessage: 'Đã xóa khỏi lịch → chuyển hoạt động sang Đã bỏ qua',
        },
      };
    });

    try {
      const res = await kconApi.deleteCalendarEvent(calEventId);
      set((prev) => ({
        activities: res.activity
          ? prev.activities.map((a) => (a.id === res.activity!.id ? res.activity! : a))
          : prev.activities,
        kconCalendarEvents: res.kconCalendarEvents,
        ui: { ...prev.ui, backendOnline: true },
      }));
    } catch {
      // offline state already updated
    }
  },

  handleNotifAction: async (notifId, choice) => {
    const notif = get().notifications.find((n) => n.id === notifId);
    if (!notif) return;

    if (notif.type === 'new_open') {
      if (choice === 'yes') {
        set((prev) => ({
          notifications: prev.notifications.map((n) =>
            n.id === notifId ? { ...n, resolved: 'Đã chốt (+)' } : n,
          ),
        }));
        if (notif.activityId) {
          await get().commitActivity(notif.activityId);
          get().openSheet('detail', notif.activityId);
        }
      } else {
        set((prev) => ({
          notifications: prev.notifications.map((n) =>
            n.id === notifId ? { ...n, resolved: 'Đã bỏ qua (−)' } : n,
          ),
        }));
        if (notif.activityId) {
          await get().skipActivity(notif.activityId);
        }
      }
    } else if (notif.type === 'deadline') {
      if (choice === 'yes') {
        set((prev) => ({
          notifications: prev.notifications.map((n) =>
            n.id === notifId ? { ...n, resolved: 'Đã mở ĐK' } : n,
          ),
        }));
        if (notif.activityId) {
          await get().registerActivity(notif.activityId);
          get().openSheet('detail', notif.activityId);
        }
      } else {
        set((prev) => ({
          notifications: prev.notifications.map((n) =>
            n.id === notifId ? { ...n, resolved: 'Để sau' } : n,
          ),
          ui: { ...prev.ui, toastMessage: 'Sẽ nhắc lại trước khi đóng form 1 tiếng' },
        }));
      }
    } else if (notif.type === 'schedule_change') {
      if (choice === 'yes') {
        set((prev) => {
          const nextActs = prev.activities.map((a) => {
            if (a.id !== notif.activityId) return a;
            const nextStart = notif.pendingStartAt || a.eventStartAt;
            return {
              ...a,
              eventStartAt: nextStart,
              eventEndAt: addMinutesIso(nextStart, a.durationMinutes),
              location: notif.pendingLocation || a.location,
              userStatus: 'saved' as const,
            };
          });
          const computed = recomputeLocalState({
            activities: nextActs,
            drlGroups: prev.drlGroups,
            personalEvents: prev.personalEvents,
            referenceNow: prev.referenceNow,
          });
          return {
            ...computed,
            notifications: prev.notifications.map((n) =>
              n.id === notifId ? { ...n, resolved: 'Giữ vẫn tham gia ✓' } : n,
            ),
            ui: {
              ...prev.ui,
              toastMessage: `Đã giữ lịch & cập nhật "${GCAL_CALENDAR_NAME}"`,
            },
          };
        });
      } else {
        set((prev) => {
          const nextActs = prev.activities.map((a) =>
            a.id === notif.activityId ? { ...a, userStatus: 'skipped' as const } : a,
          );
          const computed = recomputeLocalState({
            activities: nextActs,
            drlGroups: prev.drlGroups,
            personalEvents: prev.personalEvents,
            referenceNow: prev.referenceNow,
          });
          return {
            ...computed,
            notifications: prev.notifications.map((n) =>
              n.id === notifId ? { ...n, resolved: 'Bận rồi (−)' } : n,
            ),
            ui: {
              ...prev.ui,
              toastMessage: `Đã xóa khỏi "${GCAL_CALENDAR_NAME}" & đổi sang Đã bỏ qua`,
            },
          };
        });
      }
    } else if (notif.type === 'drl_cap') {
      if (choice === 'yes') {
        set((prev) => ({
          notifications: prev.notifications.map((n) =>
            n.id === notifId ? { ...n, resolved: 'Đã xem ĐRL' } : n,
          ),
        }));
        get().openSheet('drl');
      } else {
        const gid = notif.groupId;
        set((prev) => {
          const nextGroups = prev.drlGroups.map((g) =>
            g.id === gid ? { ...g, overrideSuggest: true } : g,
          );
          const computed = recomputeLocalState({
            activities: prev.activities,
            drlGroups: nextGroups,
            personalEvents: prev.personalEvents,
            referenceNow: prev.referenceNow,
          });
          return {
            ...computed,
            drlGroups: nextGroups,
            notifications: prev.notifications.map((n) =>
              n.id === notifId ? { ...n, resolved: 'Vẫn nhận gợi ý' } : n,
            ),
            ui: {
              ...prev.ui,
              toastMessage: 'Đã bật lại gợi ý cho nhóm ĐRL này',
            },
          };
        });
      }
    }

    try {
      const res = await kconApi.resolveNotificationAction(notifId, choice);
      set((prev) => ({
        notifications: prev.notifications.map((n) =>
          n.id === notifId ? res.notification : n,
        ),
        activities: res.activity
          ? prev.activities.map((a) => (a.id === res.activity!.id ? res.activity! : a))
          : prev.activities,
        drlGroups: res.group
          ? prev.drlGroups.map((g) => (g.id === res.group!.id ? res.group! : g))
          : prev.drlGroups,
        kconCalendarEvents: res.kconCalendarEvents,
        ui: { ...prev.ui, backendOnline: true },
      }));
    } catch {
      // optimistic offline update already applied
    }
  },

  setActiveNotifId: (notifId) =>
    set((prev) => ({ ui: { ...prev.ui, activeNotifId: notifId } })),

  setTheme: (theme) => set((prev) => ({ ui: { ...prev.ui, theme } })),

  setActiveMascot: (activeMascot) =>
    set((prev) => ({ ui: { ...prev.ui, activeMascot } })),

  setStatusTab: (statusTab) =>
    set((prev) => ({ filters: { ...prev.filters, statusTab } })),

  setDrlGroupFilter: (drlGroupId) =>
    set((prev) => ({ filters: { ...prev.filters, drlGroupId } })),

  setTopicFilter: (topic) =>
    set((prev) => ({ filters: { ...prev.filters, topic } })),

  toggleIncludeCompletedDrl: () =>
    set((prev) => ({
      filters: {
        ...prev.filters,
        includeCompletedDrl: !prev.filters.includeCompletedDrl,
      },
    })),

  setSearchQuery: (search) =>
    set((prev) => ({ filters: { ...prev.filters, search } })),

  setUnitFilter: (unitCode) =>
    set((prev) => ({ filters: { ...prev.filters, unitCode } })),

  toggleGreenCampusOnly: () =>
    set((prev) => ({
      filters: { ...prev.filters, greenCampusOnly: !prev.filters.greenCampusOnly },
    })),

  setDrsStatusFilter: (drsStatus) =>
    set((prev) => ({ filters: { ...prev.filters, drsStatus } })),

  resetActivityFilters: () =>
    set((prev) => ({
      filters: {
        ...prev.filters,
        drlGroupId: 'all',
        topic: 'all',
        includeCompletedDrl: false,
        search: '',
        unitCode: 'all',
        greenCampusOnly: false,
        drsStatus: 'all',
      },
    })),

  selectDay: (selectedDayIdx) =>
    set((prev) => ({
      filters: { ...prev.filters, selectedDayIdx },
      ui: { ...prev.ui, sheetDayIdx: selectedDayIdx },
    })),

  shiftWeek: (delta) =>
    set((prev) => ({
      filters: {
        ...prev.filters,
        weekOffset: delta === 0 ? 0 : prev.filters.weekOffset + delta,
      },
    })),

  openSheet: (tab = 'detail', activityId = null) =>
    set((prev) => ({
      ui: {
        ...prev.ui,
        sheetOpen: true,
        sheetTab: tab,
        sheetActivityId: activityId ?? prev.ui.sheetActivityId ?? prev.activities[0]?.id ?? null,
      },
    })),

  closeSheet: () =>
    set((prev) => ({ ui: { ...prev.ui, sheetOpen: false } })),

  setSheetTab: (sheetTab) =>
    set((prev) => ({ ui: { ...prev.ui, sheetTab } })),

  setSheetDayIdx: (sheetDayIdx) =>
    set((prev) => ({ ui: { ...prev.ui, sheetDayIdx } })),

  goSlide: (idx) =>
    set((prev) => ({ ui: { ...prev.ui, curSlide: ((idx % 4) + 4) % 4 } })),

  toggleAutoPlay: () =>
    set((prev) => ({ ui: { ...prev.ui, autoPlay: !prev.ui.autoPlay } })),

  toggleCalPreview: () =>
    set((prev) => ({ ui: { ...prev.ui, calPreviewOpen: !prev.ui.calPreviewOpen } })),

  showToast: (toastMessage) =>
    set((prev) => ({ ui: { ...prev.ui, toastMessage } })),

  clearToast: () =>
    set((prev) => ({ ui: { ...prev.ui, toastMessage: null } })),

  resetStoreForTest: () => {
    const fresh = createSeedState();
    set({
      uehProviderStatus: null,
      auth: fresh.auth,
      drlGroups: fresh.drlGroups,
      personalEvents: fresh.personalEvents,
      activities: fresh.activities,
      notifications: fresh.notifications,
      kconCalendarEvents: fresh.kconCalendarEvents,
      totalDrlScore: fresh.totalDrlScore,
      baseCompletedCount: fresh.baseCompletedCount,
      referenceNow: fresh.referenceNow,
      filters: {
        drlGroupId: 'all',
        topic: 'all',
        statusTab: 'suggested',
        includeCompletedDrl: false,
        weekOffset: 0,
        selectedDayIdx: 5,
        search: '',
        unitCode: 'all',
        greenCampusOnly: false,
        drsStatus: 'all',
      },
      ui: {
        theme: 'kqm',
        activeMascot: 'auto',
        activeNotifId: fresh.notifications[0]?.id || '',
        curSlide: 0,
        autoPlay: true,
        sheetOpen: false,
        sheetTab: 'detail',
        sheetActivityId: 'ev0',
        sheetDayIdx: 5,
        calPreviewOpen: false,
        backendOnline: false,
        initialized: false,
        toastMessage: null,
      },
    });
  },
}));

export function formatActivityUrgencyLabel(act: KconActivity): string {
  return `${act.shortTitle} · ${formatTimeHM(act.regDeadlineAt)}`;
}
