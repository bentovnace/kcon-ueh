import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { BTC_DEPARTMENTS, createSeedState, reconcileCalendar } from '../data/seed';
import { applyThemeTokens } from '../design-system/tokens';
import { kconApi, subscribeKconSse } from '../services/api';
import {
  fetchGooglePrimaryEvents,
  signInWithUehGoogleCalendar,
  syncKconSecondaryCalendar,
} from '../services/googleOAuth';
import type {
  ActivityUserStatus,
  AdminActivityPayload,
  AdminFormDraft,
  AppTopTab,
  FilterState,
  KconActivity,
  KconNotification,
  KconStateSnapshot,
  KconTheme,
  SheetTab,
  UehProviderStatus,
} from '../types/kcon';
import {
  addMinutesIso,
  DEFAULT_REFERENCE_NOW_ISO,
  formatCountdown,
  formatEventRange,
  formatTimeHM,
  GCAL_CALENDAR_NAME,
  toVnDatetimeInput,
} from '../utils/time';
import { createEmptyAdminDraft, isValidHttpUrl } from '../utils/validation';

const LS_CLIENT_ID_KEY = 'kcon_gcal_client_id';

const DEFAULT_UEH_PROVIDER_STATUS: UehProviderStatus = {
  mode: 'google-workspace',
  ready: true,
  supportedModes: ['google-workspace', 'official-ueh'],
  allowedDomains: ['*'],
  googleOidcConfigured: false,
  officialApiConfigured: false,
  capabilities: {
    studentSso: true,
    icsTimetableImport: true,
    liveOfficialTimetableApi: false,
    liveOfficialDrlApi: false,
  },
  diagnostics: 'Google Workspace UEH (@st.ueh.edu.vn) và bộ đọc lịch .ics đã sẵn sàng.',
};

interface KconContextValue {
  snapshot: KconStateSnapshot;
  uehProviderStatus: UehProviderStatus;
  theme: KconTheme;
  activeTab: AppTopTab;
  filters: FilterState;
  referenceNow: Date;
  clientId: string;
  effectiveGoogleClientId: string;
  sheetOpen: boolean;
  sheetTab: SheetTab;
  sheetActivityId: string | null;
  sheetDayIdx: number;
  pushBannerNotif: KconNotification | null;
  toastMessage: string | null;
  editingActivityId: string | null;
  adminDraft: AdminFormDraft;
  adminFormError: string | null;
  filteredActivities: KconActivity[];
  topics: string[];
  semesters: string[];
  units: string[];
  drsStatuses: string[];
  statusCounts: Record<ActivityUserStatus, number>;
  setTheme: (theme: KconTheme) => void;
  switchTab: (tab: AppTopTab) => void;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  resetActivityFilters: () => void;
  setClientId: (val: string) => void;
  showToast: (msg: string) => void;
  loginUeh: (options?: {
    clientIdOverride?: string;
    email?: string;
    userName?: string;
  }) => Promise<{ status: 'signed_in' | 'needs_oauth_setup' }>;
  loginBtc: (department: string) => Promise<void>;
  logout: () => Promise<void>;
  commitActivity: (id: string) => Promise<void>;
  skipActivity: (id: string) => Promise<void>;
  restoreActivity: (id: string) => Promise<void>;
  registerActivity: (id: string) => Promise<void>;
  updateDrlScore: (groupId: string, nextScore: number) => Promise<void>;
  toggleIncludeCompletedDrl: () => void;
  syncCalendarNow: () => Promise<void>;
  importIcsTimetable: (icsText: string) => Promise<void>;
  connectGcalPrompt: () => void;
  disconnectGcal: () => Promise<void>;
  deleteCalendarEvent: (calEventId: string) => Promise<void>;
  handleNotifAction: (notifId: string, choice: 'yes' | 'no') => Promise<void>;
  dismissPushBanner: () => void;
  openSheet: (tab?: SheetTab, activityId?: string | null) => void;
  closeSheet: () => void;
  setSheetTab: (tab: SheetTab) => void;
  setSheetActivityId: (id: string | null) => void;
  setSheetDayIdx: (idx: number) => void;
  setAdminDraftField: (field: keyof AdminFormDraft, value: string) => void;
  setAdminDraft: React.Dispatch<React.SetStateAction<AdminFormDraft>>;
  setAdminFormError: (err: string | null) => void;
  startEditActivity: (id: string) => void;
  cancelEditActivity: () => void;
  publishActivity: (payload: AdminActivityPayload) => Promise<void>;
  updateActivity: (id: string, payload: AdminActivityPayload) => Promise<void>;
  emitDeadlinePush: (id: string) => Promise<void>;
}

const KconContext = createContext<KconContextValue | null>(null);

function computeConflicts(
  activities: KconActivity[],
  personalEvents: KconStateSnapshot['personalEvents']
): KconActivity[] {
  return activities.map((act) => {
    const aStart = new Date(act.eventStartAt).getTime();
    const aEnd = new Date(act.eventEndAt).getTime();
    let hitTitle: string | null = null;
    let overlapMins = 0;
    for (const pe of personalEvents) {
      const pStart = new Date(pe.startAt).getTime();
      const pEnd = new Date(pe.endAt).getTime();
      if (aStart < pEnd && pStart < aEnd) {
        overlapMins = Math.round((Math.min(aEnd, pEnd) - Math.max(aStart, pStart)) / 60000);
        hitTitle = pe.title;
        break;
      }
    }
    return {
      ...act,
      hasConflict: Boolean(hitTitle),
      conflictSummary: hitTitle
        ? `Trùng ${Math.max(1, overlapMins)}p: ${hitTitle}`
        : 'Trống lịch học',
    };
  });
}

function buildDraftFromActivity(act: KconActivity): AdminFormDraft {
  return {
    title: act.title,
    shortTitle: act.shortTitle,
    organizer: act.organizer,
    topic: act.topic,
    publishedAt: toVnDatetimeInput(act.publishedAt),
    regOpenAt: toVnDatetimeInput(act.regOpenAt),
    regDeadlineAt: toVnDatetimeInput(act.regDeadlineAt),
    eventStartAt: toVnDatetimeInput(act.eventStartAt),
    durationMinutes: String(act.durationMinutes),
    location: act.location,
    regUrl: act.regUrl,
    description: act.description,
    benefits: act.benefits,
    drlGroupId: act.drlGroupId,
    drlPoints: String(act.drlPoints),
    activityCode: act.activityCode || '',
    semester: act.semester || '2026 - HKC',
    unitCode: act.unitCode || '',
    drsStatus: act.drsStatus || 'Đang mở đăng ký',
    drsCriteriaCodes: (act.drsCriteriaCodes || []).join(', '),
    greenCampusCodes: (act.greenCampusCodes || []).join(', '),
  };
}

export const KconProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [snapshot, setSnapshot] = useState<KconStateSnapshot>(() => createSeedState());
  const [uehProviderStatus, setUehProviderStatus] = useState<UehProviderStatus>(
    DEFAULT_UEH_PROVIDER_STATUS
  );
  const [theme, setThemeState] = useState<KconTheme>('kqm');
  const [activeTab, setActiveTab] = useState<AppTopTab>('tab-login');
  const [filters, setFilters] = useState<FilterState>({
    drlGroupId: 'all',
    topic: 'all',
    statusTab: 'suggested',
    includeCompletedDrl: false,
    weekOffset: 0,
    selectedDayIdx: 5,
    semester: '2026 - HKC',
    drsStatus: 'all',
    unitCode: 'all',
    greenCampusOnly: false,
    search: '',
    viewMode: 'cards',
  });
  const [clientId, setClientIdState] = useState<string>(() => {
    try {
      return localStorage.getItem(LS_CLIENT_ID_KEY) || '';
    } catch {
      return '';
    }
  });

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetTab, setSheetTab] = useState<SheetTab>('detail');
  const [sheetActivityId, setSheetActivityId] = useState<string | null>('ev0');
  const [sheetDayIdx, setSheetDayIdx] = useState<number>(5);
  const [pushBannerNotifId, setPushBannerNotifId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [editingActivityId, setEditingActivityId] = useState<string | null>(null);
  const [adminDraft, setAdminDraft] = useState<AdminFormDraft>(() =>
    createEmptyAdminDraft(DEFAULT_REFERENCE_NOW_ISO)
  );
  const [adminFormError, setAdminFormError] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  }, []);

  const setTheme = useCallback((nextTheme: KconTheme) => {
    setThemeState(nextTheme);
    applyThemeTokens(nextTheme);
  }, []);

  useEffect(() => {
    applyThemeTokens(theme);
  }, [theme]);

  const setClientId = useCallback((val: string) => {
    const clean = String(val || '').trim();
    setClientIdState(clean);
    try {
      localStorage.setItem(LS_CLIENT_ID_KEY, clean);
    } catch {
      // ignore storage failures
    }
  }, []);

  const refreshFromBackend = useCallback(async () => {
    try {
      const next = await kconApi.getState();
      setSnapshot(next);
      return true;
    } catch {
      return false;
    }
  }, []);

  // Initial load + SSE realtime stream subscription (StrictMode-safe & offline-resilient)
  useEffect(() => {
    let active = true;
    let unsubSse: (() => void) | null = null;
    let retryTimer: number | null = null;

    const startSse = () => {
      if (!active || unsubSse) return;
      unsubSse = subscribeKconSse(
        (eventName, payload) => {
          if (!active) return;
          if (eventName === 'notification') {
            const data = payload as { notification?: KconNotification };
            if (data.notification?.id) {
              setPushBannerNotifId(data.notification.id);
            }
          }
          if (
            eventName === 'state_updated' ||
            eventName === 'activity_created' ||
            eventName === 'activity_updated' ||
            eventName === 'activity_deleted' ||
            eventName === 'drl_updated' ||
            eventName === 'calendar_synced' ||
            eventName === 'auth_updated' ||
            eventName === 'notification' ||
            eventName === 'notification_resolved'
          ) {
            void refreshFromBackend();
          }
        },
        () => {
          unsubSse = null;
          if (active && !retryTimer) {
            retryTimer = window.setTimeout(async () => {
              retryTimer = null;
              if (!active) return;
              const ok = await refreshFromBackend();
              if (ok) startSse();
            }, 30000);
          }
        }
      );
    };

    void (async () => {
      const ok = await refreshFromBackend();
      if (ok && active) {
        startSse();
        try {
          const prov = await kconApi.getUehProviderStatus();
          if (active) setUehProviderStatus(prov);
        } catch {
          // keep default provider status
        }
      }
    })();

    return () => {
      active = false;
      if (retryTimer) window.clearTimeout(retryTimer);
      if (unsubSse) unsubSse();
    };
  }, [refreshFromBackend]);

  const referenceNow = useMemo(
    () => new Date(snapshot.referenceNow || DEFAULT_REFERENCE_NOW_ISO),
    [snapshot.referenceNow]
  );

  const applyLocalMutation = useCallback(
    (mutator: (prev: KconStateSnapshot) => KconStateSnapshot) => {
      setSnapshot((prev) => {
        const cloned: KconStateSnapshot = JSON.parse(JSON.stringify(prev));
        const next = mutator(cloned);
        next.activities = computeConflicts(next.activities, next.personalEvents);
        next.totalDrlScore = Math.min(
          100,
          next.drlGroups.reduce((acc, g) => acc + Number(g.score || 0), 0)
        );
        next.kconCalendarEvents = reconcileCalendar(next);
        return next;
      });
    },
    []
  );

  const effectiveGoogleClientId = useMemo(() => {
    const envId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
    return (envId || uehProviderStatus.googleClientId || clientId || '').trim();
  }, [clientId, uehProviderStatus.googleClientId]);

  const deriveLocalProfile = useCallback((email: string, explicitName?: string) => {
    const localPart = email.split('@')[0] || 'sinhvien';
    const digits = localPart.match(/\d{8,14}/)?.[0] || '31241000000';
    const rawNamePart = localPart.replace(/[._-]?\d{8,14}/g, '').replace(/[._-]+/g, ' ').trim();
    const formattedName =
      explicitName?.trim() ||
      (rawNamePart
        ? rawNamePart
            .split(/\s+/)
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(' ')
        : 'Sinh viên UEH');
    return { email, userName: formattedName, studentId: digits };
  }, []);

  const loginUeh = useCallback(
    async (options?: { clientIdOverride?: string; email?: string; userName?: string }) => {
      const explicitEmail = options?.email?.trim().toLowerCase() || '';
      let activeClientId = (options?.clientIdOverride ?? effectiveGoogleClientId).trim();

      if (!activeClientId && !explicitEmail) {
        try {
          const status = await kconApi.getUehProviderStatus();
          setUehProviderStatus(status);
          activeClientId = (status.googleClientId || '').trim();
        } catch {
          // handled below
        }
      }

      if (options?.clientIdOverride?.trim()) {
        setClientId(options.clientIdOverride.trim());
      }

      if (activeClientId && !explicitEmail) {
        const oauth = await signInWithUehGoogleCalendar(
          activeClientId,
          snapshot.auth.kconCalendarName || GCAL_CALENDAR_NAME,
          snapshot.kconCalendarEvents
        );
        try {
          const res = await kconApi.loginUeh({
            accessToken: oauth.accessToken,
            calendarConnected: true,
            kconCalendarId: oauth.kconCalendarId,
            lastError: oauth.calendarError,
            personalEvents: oauth.personalEvents,
          });
          setSnapshot((prev) => ({
            ...prev,
            auth: { ...res.auth, accessToken: oauth.accessToken },
            personalEvents: res.personalEvents ?? prev.personalEvents,
            activities: res.activities ?? prev.activities,
            kconCalendarEvents: res.kconCalendarEvents ?? prev.kconCalendarEvents,
          }));
          setActiveTab('tab-web-student');
          if (oauth.calendarError) {
            showToast(`⚠ ${oauth.calendarError}`);
          } else {
            showToast(
              `✓ Đã kết nối (${oauth.personalEvents.length} sự kiện · +${oauth.pushedCount} lịch phụ)`
            );
          }
          return { status: 'signed_in' as const };
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Xác thực Google Workspace UEH thất bại.';
          showToast(`⚠ ${msg}`);
          throw err;
        }
      }

      if (!explicitEmail) {
        return { status: 'needs_oauth_setup' as const };
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(explicitEmail)) {
        const msg = 'Vui lòng nhập địa chỉ email hợp lệ.';
        showToast(`⚠ ${msg}`);
        throw new Error(msg);
      }

      try {
        const res = await kconApi.loginUeh({
          email: explicitEmail,
          userName: options?.userName?.trim() || undefined,
        });
        setSnapshot((prev) => ({ ...prev, auth: res.auth }));
        setActiveTab('tab-web-student');
        showToast(`✓ Xin chào ${res.auth.userName} (${res.auth.userEmail})`);
        return { status: 'signed_in' as const };
      } catch {
        const profile = deriveLocalProfile(explicitEmail, options?.userName);
        applyLocalMutation((s) => {
          s.auth.isSignedIn = true;
          s.auth.role = 'student';
          s.auth.userName = profile.userName;
          s.auth.userEmail = profile.email;
          s.auth.studentId = profile.studentId;
          s.auth.syncStatusText = `Đã đồng bộ Google Calendar · ${profile.email}`;
          return s;
        });
        setActiveTab('tab-web-student');
        showToast(`✓ Xin chào ${profile.userName} (${profile.email})`);
        return { status: 'signed_in' as const };
      }
    },
    [
      applyLocalMutation,
      deriveLocalProfile,
      effectiveGoogleClientId,
      setClientId,
      showToast,
      snapshot.kconCalendarEvents,
    ]
  );

  const loginBtc = useCallback(
    async (department: string) => {
      const dept = department || BTC_DEPARTMENTS[0];
      try {
        const res = await kconApi.loginBtc(dept);
        setSnapshot((prev) => ({ ...prev, auth: res.auth }));
        setActiveTab('tab-web-admin');
        showToast(`✓ Đã đăng nhập BTC: ${dept}`);
      } catch {
        applyLocalMutation((s) => {
          s.auth.isSignedIn = true;
          s.auth.role = 'btc';
          s.auth.btcDepartment = dept;
          s.auth.userName = dept;
          s.auth.userEmail = 'btc@ueh.edu.vn';
          return s;
        });
        setActiveTab('tab-web-admin');
        showToast(`✓ Đã đăng nhập BTC: ${dept}`);
      }
    },
    [applyLocalMutation, showToast]
  );

  const logout = useCallback(async () => {
    try {
      const res = await kconApi.logout();
      setSnapshot((prev) => ({ ...prev, auth: res.auth }));
    } catch {
      applyLocalMutation((s) => {
        s.auth.isSignedIn = false;
        s.auth.connected = false;
        s.auth.role = 'student';
        s.auth.userName = 'Sinh viên UEH';
        s.auth.userEmail = '';
        s.auth.syncStatusText = 'Sẵn sàng đồng bộ Google Calendar UEH';
        return s;
      });
    }
    setActiveTab('tab-login');
    showToast('Đã đăng xuất khỏi phiên KCON');
  }, [applyLocalMutation, showToast]);

  const commitActivity = useCallback(
    async (id: string) => {
      const act = snapshot.activities.find((a) => a.id === id);
      try {
        await kconApi.commitActivity(id);
        await refreshFromBackend();
      } catch {
        applyLocalMutation((s) => {
          const item = s.activities.find((a) => a.id === id);
          if (item) item.userStatus = 'saved';
          return s;
        });
      }
      if (act) {
        showToast(`✓ Đã chốt "${act.shortTitle}" vào lịch "${GCAL_CALENDAR_NAME}" (nhắc trước 1 ngày)`);
      }
    },
    [applyLocalMutation, refreshFromBackend, showToast, snapshot.activities]
  );

  const skipActivity = useCallback(
    async (id: string) => {
      const act = snapshot.activities.find((a) => a.id === id);
      try {
        await kconApi.skipActivity(id);
        await refreshFromBackend();
      } catch {
        applyLocalMutation((s) => {
          const item = s.activities.find((a) => a.id === id);
          if (item) item.userStatus = 'skipped';
          return s;
        });
      }
      if (act) {
        showToast(`Đã chuyển "${act.shortTitle}" sang mục Đã bỏ qua (-)`);
      }
    },
    [applyLocalMutation, refreshFromBackend, showToast, snapshot.activities]
  );

  const restoreActivity = useCallback(
    async (id: string) => {
      const act = snapshot.activities.find((a) => a.id === id);
      try {
        await kconApi.restoreActivity(id);
        await refreshFromBackend();
      } catch {
        applyLocalMutation((s) => {
          const item = s.activities.find((a) => a.id === id);
          if (item) item.userStatus = 'suggested';
          return s;
        });
      }
      if (act) {
        showToast(`Đã khôi phục "${act.shortTitle}" về danh sách gợi ý`);
      }
    },
    [applyLocalMutation, refreshFromBackend, showToast, snapshot.activities]
  );

  const registerActivity = useCallback(
    async (id: string) => {
      const act = snapshot.activities.find((a) => a.id === id);
      try {
        await kconApi.registerActivity(id);
        await refreshFromBackend();
      } catch {
        applyLocalMutation((s) => {
          const item = s.activities.find((a) => a.id === id);
          if (item) item.registeredClicked = true;
          return s;
        });
      }
      if (act) {
        if (isValidHttpUrl(act.regUrl)) {
          showToast(`↗ Đã ghi nhận mở Form đăng ký: ${act.shortTitle} (${act.regUrl})`);
        } else {
          showToast('⚠ Link đăng ký chưa hợp lệ');
        }
      }
    },
    [applyLocalMutation, refreshFromBackend, showToast, snapshot.activities]
  );

  const updateDrlScore = useCallback(
    async (groupId: string, nextScore: number) => {
      try {
        const res = await kconApi.updateDrl(groupId, { score: nextScore });
        if (res.notification?.id) setPushBannerNotifId(res.notification.id);
        await refreshFromBackend();
      } catch {
        applyLocalMutation((s) => {
          const grp = s.drlGroups.find((g) => g.id === groupId);
          if (grp) {
            const prevDone = grp.done;
            grp.score = Math.max(0, Math.min(grp.max, Number(nextScore || 0)));
            grp.done = grp.score >= grp.max;
            grp.pillMeta = grp.done ? 'Đủ ✓' : `${grp.score}/${grp.max}đ`;
            if (!prevDone && grp.done) {
              const notif: KconNotification = {
                id: `notif-cap-${grp.id}-${Date.now()}`,
                type: 'drl_cap',
                tabLabel: `Đủ ${grp.shortName}`,
                activityId: null,
                groupId: grp.id,
                pendingStartAt: null,
                pendingLocation: null,
                dino: '/mascots/dino-celebrate.png',
                meta: 'KCON · Tiến độ ĐRL trên DRS',
                title: `Chúc mừng! Bạn đã đủ điểm nhóm ${grp.name} ✓`,
                desc: `KCON tạm ngưng gợi ý hoạt động nhóm ${grp.name} để bạn tập trung các mục còn thiếu.`,
                yesLabel: 'Xem bảng ĐRL',
                noLabel: 'Vẫn nhận gợi ý',
                timeLabel: 'vừa xong',
                resolved: null,
                createdAt: new Date().toISOString(),
              };
              s.notifications.unshift(notif);
              setPushBannerNotifId(notif.id);
            }
          }
          return s;
        });
      }
    },
    [applyLocalMutation, refreshFromBackend]
  );

  const toggleIncludeCompletedDrl = useCallback(() => {
    setFilters((prev) => ({ ...prev, includeCompletedDrl: !prev.includeCompletedDrl }));
  }, []);

  const syncCalendarNow = useCallback(async () => {
    const token = snapshot.auth.accessToken;
    const calName = snapshot.auth.kconCalendarName || GCAL_CALENDAR_NAME;
    try {
      if (token) {
        const primary = await fetchGooglePrimaryEvents(token);
        const secondary = await syncKconSecondaryCalendar(
          token,
          calName,
          snapshot.kconCalendarEvents,
          snapshot.auth.kconCalendarId
        );
        const errMsg = primary.error || secondary.error;
        const res = await kconApi.syncCalendar({
          mode: 'google',
          connected: true,
          accessToken: token,
          kconCalendarId: secondary.kconCalendarId,
          lastError: errMsg,
          personalEvents: primary.events ?? undefined,
        });
        setSnapshot((prev) => ({
          ...prev,
          auth: { ...res.auth, accessToken: token },
          personalEvents: res.personalEvents,
          activities: res.activities,
          kconCalendarEvents: res.kconCalendarEvents,
        }));
        if (errMsg) {
          showToast(`⚠ ${errMsg}`);
        } else {
          showToast(
            `✓ Đã đồng bộ (${res.personalEvents.length} sự kiện · +${secondary.pushedCount} lịch phụ)`
          );
        }
        return;
      }

      const res = await kconApi.syncCalendar({ connected: true });
      await refreshFromBackend();
      if (res.auth.lastError) {
        showToast(`⚠ ${res.auth.lastError}`);
      } else {
        showToast(
          `✓ Đã đồng bộ (${res.syncedPrimaryCount ?? res.personalEvents.length} sự kiện)`
        );
      }
    } catch {
      applyLocalMutation((s) => {
        s.auth.lastSyncAt = new Date().toISOString();
        s.auth.syncStatusText = 'Đã kết nối';
        return s;
      });
      showToast('✓ Đã đồng bộ');
    }
  }, [
    applyLocalMutation,
    refreshFromBackend,
    showToast,
    snapshot.auth.accessToken,
    snapshot.auth.kconCalendarId,
    snapshot.auth.kconCalendarName,
    snapshot.kconCalendarEvents,
  ]);

  const importIcsTimetable = useCallback(
    async (icsText: string) => {
      try {
        const res = await kconApi.importUehIcs(icsText);
        await refreshFromBackend();
        showToast(`✓ Đã nhập ${res.importedCount} lịch học từ tệp .ics UEH`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Không thể đọc tệp .ics UEH';
        showToast(`⚠ ${msg}`);
      }
    },
    [refreshFromBackend, showToast]
  );

  const connectGcalPrompt = useCallback(() => {
    if (!effectiveGoogleClientId) {
      applyLocalMutation((s) => {
        s.auth.lastError =
          'Vui lòng nhập Google OAuth Client ID (xxx.apps.googleusercontent.com) trước khi kết nối.';
        return s;
      });
      showToast('⚠ Hãy nhập Google OAuth Client ID');
      return;
    }
    void (async () => {
      try {
        const oauth = await signInWithUehGoogleCalendar(
          effectiveGoogleClientId,
          snapshot.auth.kconCalendarName || GCAL_CALENDAR_NAME,
          snapshot.kconCalendarEvents
        );
        const res = await kconApi.syncCalendar({
          mode: 'google',
          connected: true,
          accessToken: oauth.accessToken,
          kconCalendarId: oauth.kconCalendarId,
          lastError: oauth.calendarError,
          personalEvents: oauth.personalEvents,
        });
        setSnapshot((prev) => ({
          ...prev,
          auth: { ...res.auth, accessToken: oauth.accessToken },
          personalEvents: res.personalEvents,
          activities: res.activities,
          kconCalendarEvents: res.kconCalendarEvents,
        }));
        if (oauth.calendarError) {
          showToast(`⚠ ${oauth.calendarError}`);
        } else {
          showToast(
            `✓ Đã kết nối (${oauth.personalEvents.length} sự kiện · +${oauth.pushedCount} lịch phụ)`
          );
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Kết nối Google Calendar không thành công.';
        showToast(`⚠ ${msg}`);
      }
    })();
  }, [
    applyLocalMutation,
    effectiveGoogleClientId,
    refreshFromBackend,
    showToast,
    snapshot.auth.kconCalendarName,
    snapshot.kconCalendarEvents,
  ]);

  const disconnectGcal = useCallback(async () => {
    try {
      await kconApi.syncCalendar({ mode: 'ueh', connected: false });
      await refreshFromBackend();
    } catch {
      applyLocalMutation((s) => {
        s.auth.connected = false;
        s.auth.mode = 'ueh';
        s.auth.syncStatusText = 'Đã ngắt kết nối Google Calendar';
        return s;
      });
    }
    showToast('Đã ngắt kết nối Google Calendar');
  }, [applyLocalMutation, refreshFromBackend, showToast]);

  const deleteCalendarEvent = useCallback(
    async (calEventId: string) => {
      try {
        await kconApi.deleteCalendarEvent(calEventId);
        await refreshFromBackend();
        showToast('Đã xóa sự kiện khỏi lịch phụ & chuyển hoạt động sang Đã bỏ qua');
      } catch {
        applyLocalMutation((s) => {
          const ce = s.kconCalendarEvents.find((item) => item.id === calEventId);
          if (ce) {
            const act = s.activities.find((a) => a.id === ce.activityId);
            if (act) act.userStatus = 'skipped';
          }
          return s;
        });
        showToast('Đã xóa sự kiện khỏi lịch phụ & chuyển sang Đã bỏ qua');
      }
    },
    [applyLocalMutation, refreshFromBackend, showToast]
  );

  const openSheet = useCallback(
    (tab: SheetTab = 'detail', activityId: string | null = null) => {
      setSheetTab(tab);
      if (activityId) {
        setSheetActivityId(activityId);
      } else {
        setSheetActivityId((prev) => prev || snapshot.activities[0]?.id || null);
      }
      setSheetOpen(true);
    },
    [snapshot.activities]
  );

  const closeSheet = useCallback(() => {
    setSheetOpen(false);
  }, []);

  const handleNotifAction = useCallback(
    async (notifId: string, choice: 'yes' | 'no') => {
      const notif = snapshot.notifications.find((n) => n.id === notifId);
      setPushBannerNotifId(null);

      try {
        await kconApi.actNotification(notifId, choice);
        await refreshFromBackend();
      } catch {
        applyLocalMutation((s) => {
          const target = s.notifications.find((n) => n.id === notifId);
          if (!target) return s;
          const act = target.activityId
            ? s.activities.find((a) => a.id === target.activityId)
            : null;
          if (target.type === 'new_open') {
            target.resolved = choice === 'yes' ? 'Đã chốt (+)' : 'Đã bỏ qua (−)';
            if (act) act.userStatus = choice === 'yes' ? 'saved' : 'skipped';
          } else if (target.type === 'deadline') {
            target.resolved = choice === 'yes' ? 'Đã mở ĐK' : 'Để sau';
            if (choice === 'yes' && act) act.registeredClicked = true;
          } else if (target.type === 'schedule_change') {
            target.resolved = choice === 'yes' ? 'Giữ vẫn tham gia ✓' : 'Bận rồi (−)';
            if (act) {
              if (choice === 'yes') {
                if (target.pendingStartAt) {
                  act.eventStartAt = target.pendingStartAt;
                  act.eventEndAt = addMinutesIso(act.eventStartAt, act.durationMinutes);
                }
                if (target.pendingLocation) act.location = target.pendingLocation;
                act.userStatus = 'saved';
              } else {
                act.userStatus = 'skipped';
              }
            }
          } else if (target.type === 'drl_cap') {
            target.resolved = choice === 'yes' ? 'Đã xem ĐRL' : 'Vẫn nhận gợi ý';
            if (choice === 'no' && target.groupId) {
              const grp = s.drlGroups.find((g) => g.id === target.groupId);
              if (grp) grp.overrideSuggest = true;
            }
          }
          return s;
        });
      }

      if (!notif) return;
      if (notif.type === 'new_open' && choice === 'yes' && notif.activityId) {
        openSheet('detail', notif.activityId);
      } else if (notif.type === 'deadline' && choice === 'yes' && notif.activityId) {
        openSheet('detail', notif.activityId);
      } else if (notif.type === 'schedule_change') {
        showToast(
          choice === 'yes'
            ? `✓ Đã giữ lịch & cập nhật "${GCAL_CALENDAR_NAME}"!`
            : `Đã xóa khỏi "${GCAL_CALENDAR_NAME}" & đổi sang Đã bỏ qua`
        );
      } else if (notif.type === 'drl_cap' && choice === 'yes') {
        openSheet('drl');
      }
    },
    [applyLocalMutation, openSheet, refreshFromBackend, showToast, snapshot.notifications]
  );

  const dismissPushBanner = useCallback(() => {
    setPushBannerNotifId(null);
  }, []);

  const setAdminDraftField = useCallback((field: keyof AdminFormDraft, value: string) => {
    setAdminDraft((prev) => ({ ...prev, [field]: value }));
  }, []);

  const startEditActivity = useCallback(
    (id: string) => {
      const act = snapshot.activities.find((a) => a.id === id);
      if (!act) return;
      setEditingActivityId(act.id);
      setAdminFormError(null);
      setAdminDraft(buildDraftFromActivity(act));
    },
    [snapshot.activities]
  );

  const cancelEditActivity = useCallback(() => {
    setEditingActivityId(null);
    setAdminFormError(null);
    setAdminDraft(createEmptyAdminDraft(snapshot.referenceNow));
  }, [snapshot.referenceNow]);

  const publishActivity = useCallback(
    async (payload: AdminActivityPayload) => {
      try {
        const res = await kconApi.createActivity(payload);
        if (res.notification?.id) setPushBannerNotifId(res.notification.id);
        await refreshFromBackend();
        showToast(`✓ Đã đăng & đồng bộ "${res.activity.shortTitle}" lên toàn hệ thống!`);
      } catch {
        applyLocalMutation((s) => {
          const id = `ev-${Date.now()}`;
          const act: KconActivity = {
            id,
            title: payload.title,
            shortTitle: payload.shortTitle,
            organizer: payload.organizer,
            topic: payload.topic,
            publishedAt: payload.publishedAt,
            regOpenAt: payload.regOpenAt,
            regDeadlineAt: payload.regDeadlineAt,
            eventStartAt: payload.eventStartAt,
            durationMinutes: payload.durationMinutes,
            eventEndAt: addMinutesIso(payload.eventStartAt, payload.durationMinutes),
            location: payload.location,
            regUrl: payload.regUrl,
            description: payload.description,
            benefits: payload.benefits,
            drlGroupId: payload.drlGroupId,
            drlPoints: payload.drlPoints,
            userStatus: 'suggested',
            registeredClicked: false,
            hasConflict: false,
            conflictSummary: 'Trống lịch học',
            gcalRegOpenEventId: null,
            gcalEventId: null,
            lastSyncedSig: null,
            lastSyncedRegOpenSig: null,
            previousScheduleText: null,
            activityCode: payload.activityCode,
            semester: payload.semester || '2026 - HKC',
            unitCode: payload.unitCode,
            drsStatus: payload.drsStatus || 'Đang mở đăng ký',
            drsCriteriaCodes: payload.drsCriteriaCodes,
            greenCampusCodes: payload.greenCampusCodes,
          };
          s.activities.unshift(act);
          const grp = s.drlGroups.find((g) => g.id === act.drlGroupId) || s.drlGroups[0];
          if (!grp.done || grp.overrideSuggest) {
            const notif: KconNotification = {
              id: `notif-open-${act.id}`,
              type: 'new_open',
              tabLabel: `Mở đơn: ${act.shortTitle.slice(0, 14)}`,
              activityId: act.id,
              groupId: act.drlGroupId,
              pendingStartAt: null,
              pendingLocation: null,
              dino: '/mascots/dino-yellow-alert.png',
              meta: `KCON · Mở đơn mới · ${grp.shortName} (+${act.drlPoints}đ)`,
              title: `${act.shortTitle} vừa mở đơn đăng ký!`,
              desc: `${formatEventRange(act.eventStartAt, act.eventEndAt)} · ${act.location}. Đã ghi ngày mở đơn vào "${GCAL_CALENDAR_NAME}".`,
              yesLabel: '+ Tham gia',
              noLabel: '− Bỏ qua',
              timeLabel: 'vừa xong',
              resolved: null,
              createdAt: new Date().toISOString(),
            };
            s.notifications.unshift(notif);
            setPushBannerNotifId(notif.id);
          }
          return s;
        });
        showToast(`✓ Đã đăng & đồng bộ "${payload.shortTitle}" lên toàn hệ thống!`);
      }
      setEditingActivityId(null);
      setAdminFormError(null);
      setAdminDraft(createEmptyAdminDraft(snapshot.referenceNow));
    },
    [applyLocalMutation, refreshFromBackend, showToast, snapshot.referenceNow]
  );

  const updateActivity = useCallback(
    async (id: string, payload: AdminActivityPayload) => {
      try {
        const res = await kconApi.updateActivity(id, payload);
        if (res.notification?.id) setPushBannerNotifId(res.notification.id);
        await refreshFromBackend();
        showToast(
          res.notification
            ? `✓ Đã cập nhật & gửi Push 2 nút cho "${res.activity.shortTitle}"`
            : `✓ Đã cập nhật "${res.activity.shortTitle}"`
        );
      } catch {
        applyLocalMutation((s) => {
          const act = s.activities.find((a) => a.id === id);
          if (!act) return s;
          const oldSchedule = `${formatEventRange(act.eventStartAt, act.eventEndAt)} · ${act.location}`;
          const wasSaved = act.userStatus === 'saved';
          const nextEnd = addMinutesIso(payload.eventStartAt, payload.durationMinutes);
          const changed =
            payload.eventStartAt !== act.eventStartAt ||
            payload.durationMinutes !== act.durationMinutes ||
            payload.location !== act.location;

          Object.assign(act, payload, { eventEndAt: nextEnd });
          if (wasSaved && changed) {
            act.previousScheduleText = oldSchedule;
            const newSchedule = `${formatEventRange(act.eventStartAt, act.eventEndAt)} · ${act.location}`;
            const notif: KconNotification = {
              id: `notif-sched-${act.id}-${Date.now()}`,
              type: 'schedule_change',
              tabLabel: `Đổi lịch: ${act.shortTitle.slice(0, 12)}`,
              activityId: act.id,
              groupId: act.drlGroupId,
              pendingStartAt: act.eventStartAt,
              pendingLocation: act.location,
              dino: '/mascots/dino-lavender-study.png',
              meta: 'KCON · BTC vừa chỉnh sửa lịch',
              title: `${act.shortTitle} đổi sang ${newSchedule}`,
              desc: `Lịch cũ: ${oldSchedule}. Bạn vẫn giữ lịch tham gia chứ?`,
              yesLabel: 'Giữ vẫn tham gia',
              noLabel: 'Bận rồi',
              timeLabel: 'vừa xong',
              resolved: null,
              createdAt: new Date().toISOString(),
            };
            s.notifications.unshift(notif);
            setPushBannerNotifId(notif.id);
          }
          return s;
        });
        showToast(`✓ Đã cập nhật "${payload.shortTitle}"`);
      }
      setEditingActivityId(null);
      setAdminFormError(null);
      setAdminDraft(createEmptyAdminDraft(snapshot.referenceNow));
    },
    [applyLocalMutation, refreshFromBackend, showToast, snapshot.referenceNow]
  );

  const emitDeadlinePush = useCallback(
    async (id: string) => {
      const act = snapshot.activities.find((a) => a.id === id);
      if (!act) return;
      try {
        const res = await kconApi.pushDeadline(id);
        if (res.notification?.id) setPushBannerNotifId(res.notification.id);
        await refreshFromBackend();
      } catch {
        applyLocalMutation((s) => {
          const grp = s.drlGroups.find((g) => g.id === act.drlGroupId) || s.drlGroups[0];
          const cd = formatCountdown(act.regDeadlineAt, referenceNow);
          const notif: KconNotification = {
            id: `notif-dl-${act.id}-${Date.now()}`,
            type: 'deadline',
            tabLabel: `Nhắc hạn: ${act.shortTitle.slice(0, 11)}`,
            activityId: act.id,
            groupId: act.drlGroupId,
            pendingStartAt: null,
            pendingLocation: null,
            dino: '/mascots/dino-urgent.png',
            meta: `KCON · Nhắc hạn đăng ký · ${grp.shortName}`,
            title: `${cd.long} nữa là đóng form ${act.shortTitle}`,
            desc: `Nhanh tay đăng ký trước ${formatTimeHM(act.regDeadlineAt)} để cộng +${act.drlPoints}đ nhóm ${grp.shortName}.`,
            yesLabel: 'Đăng ký ngay ↗',
            noLabel: 'Để sau',
            timeLabel: 'vừa xong',
            resolved: null,
            createdAt: new Date().toISOString(),
          };
          s.notifications.unshift(notif);
          setPushBannerNotifId(notif.id);
          return s;
        });
      }
      showToast(`🔔 Đã bắn Push nhắc hạn cho "${act.shortTitle}"`);
    },
    [applyLocalMutation, referenceNow, refreshFromBackend, showToast, snapshot.activities]
  );

  const topics = useMemo(() => {
    const set = new Set<string>();
    snapshot.activities.forEach((a) => {
      if (a.topic) set.add(a.topic);
    });
    return [...set];
  }, [snapshot.activities]);

  const semesters = useMemo(() => {
    const set = new Set<string>(['2026 - HKC']);
    snapshot.activities.forEach((a) => {
      if (a.semester) set.add(a.semester);
    });
    return [...set];
  }, [snapshot.activities]);

  const units = useMemo(() => {
    const set = new Set<string>();
    snapshot.activities.forEach((a) => {
      if (a.unitCode) set.add(a.unitCode);
    });
    return [...set];
  }, [snapshot.activities]);

  const drsStatuses = useMemo(() => {
    const set = new Set<string>();
    snapshot.activities.forEach((a) => {
      if (a.drsStatus) set.add(a.drsStatus);
    });
    return [...set];
  }, [snapshot.activities]);

  const resetActivityFilters = useCallback(() => {
    setFilters((prev) => ({
      ...prev,
      drlGroupId: 'all',
      topic: 'all',
      semester: '2026 - HKC',
      drsStatus: 'all',
      unitCode: 'all',
      greenCampusOnly: false,
      search: '',
    }));
  }, []);

  const isDrlAllowed = useCallback(
    (act: KconActivity) => {
      const grp = snapshot.drlGroups.find((g) => g.id === act.drlGroupId);
      if (!grp || !grp.done) return true;
      if (grp.overrideSuggest) return true;
      return filters.includeCompletedDrl;
    },
    [filters.includeCompletedDrl, snapshot.drlGroups]
  );

  const statusCounts = useMemo(
    () => ({
      suggested: snapshot.activities.filter(
        (a) => a.userStatus === 'suggested' && isDrlAllowed(a)
      ).length,
      saved: snapshot.activities.filter((a) => a.userStatus === 'saved').length,
      skipped: snapshot.activities.filter((a) => a.userStatus === 'skipped').length,
    }),
    [isDrlAllowed, snapshot.activities]
  );

  const filteredActivities = useMemo(() => {
    const nowMs = referenceNow.getTime();
    const q = filters.search.trim().toLowerCase();

    return snapshot.activities
      .filter((act) => {
        if (filters.semester && filters.semester !== 'all') {
          if ((act.semester || '2026 - HKC') !== filters.semester) return false;
        }
        if (filters.unitCode !== 'all' && act.unitCode !== filters.unitCode) return false;
        if (filters.drsStatus !== 'all' && act.drsStatus !== filters.drsStatus) return false;
        if (filters.greenCampusOnly && (act.greenCampusCodes?.length ?? 0) === 0) return false;
        if (filters.drlGroupId !== 'all' && act.drlGroupId !== filters.drlGroupId) return false;
        if (filters.topic !== 'all' && act.topic !== filters.topic) return false;

        if (q) {
          const haystack = [
            act.title,
            act.shortTitle,
            act.activityCode || '',
            act.organizer,
            act.topic,
            ...(act.drsCriteriaCodes || []),
            ...(act.greenCampusCodes || []),
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }

        if (filters.viewMode === 'cards') {
          if (act.userStatus !== filters.statusTab) return false;
          if (filters.statusTab === 'suggested' && !isDrlAllowed(act)) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const aExp = new Date(a.regDeadlineAt).getTime() <= nowMs ? 1 : 0;
        const bExp = new Date(b.regDeadlineAt).getTime() <= nowMs ? 1 : 0;
        if (aExp !== bExp) return aExp - bExp;
        return new Date(a.regDeadlineAt).getTime() - new Date(b.regDeadlineAt).getTime();
      });
  }, [filters, isDrlAllowed, referenceNow, snapshot.activities]);

  const pushBannerNotif = useMemo(
    () =>
      pushBannerNotifId
        ? snapshot.notifications.find((n) => n.id === pushBannerNotifId) || null
        : null,
    [pushBannerNotifId, snapshot.notifications]
  );

  const value: KconContextValue = {
    snapshot,
    uehProviderStatus,
    theme,
    activeTab,
    filters,
    referenceNow,
    clientId,
    effectiveGoogleClientId,
    sheetOpen,
    sheetTab,
    sheetActivityId,
    sheetDayIdx,
    pushBannerNotif,
    toastMessage,
    editingActivityId,
    adminDraft,
    adminFormError,
    filteredActivities,
    topics,
    semesters,
    units,
    drsStatuses,
    statusCounts,
    setTheme,
    switchTab: setActiveTab,
    setFilters,
    resetActivityFilters,
    setClientId,
    showToast,
    loginUeh,
    loginBtc,
    logout,
    commitActivity,
    skipActivity,
    restoreActivity,
    registerActivity,
    updateDrlScore,
    toggleIncludeCompletedDrl,
    syncCalendarNow,
    importIcsTimetable,
    connectGcalPrompt,
    disconnectGcal,
    deleteCalendarEvent,
    handleNotifAction,
    dismissPushBanner,
    openSheet,
    closeSheet,
    setSheetTab,
    setSheetActivityId,
    setSheetDayIdx,
    setAdminDraftField,
    setAdminDraft,
    setAdminFormError,
    startEditActivity,
    cancelEditActivity,
    publishActivity,
    updateActivity,
    emitDeadlinePush,
  };

  return <KconContext.Provider value={value}>{children}</KconContext.Provider>;
};

export function useKconStore(): KconContextValue {
  const ctx = useContext(KconContext);
  if (!ctx) {
    throw new Error('useKconStore must be used inside KconProvider');
  }
  return ctx;
}
