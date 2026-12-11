import crypto from 'node:crypto';
import type {
  AuthMode,
  AuthState,
  DrlGroup,
  KconActivity,
  KconCalendarEvent,
  KconNotification,
  KconStateSnapshot,
  PersonalEvent,
} from '../types/kcon.js';
import { KconDatabase } from '../db/database.js';
import {
  DEFAULT_BTC_DEPARTMENT,
  GCAL_CALENDAR_NAME,
} from '../db/seed.js';
import {
  createUehProvider,
  type UehProvider,
  type UehProviderStatus,
} from '../providers/ueh/index.js';
import { SseBroker } from '../sse/sseBroker.js';
import {
  computeConflictsForActivities,
  getDrlGroup,
  getTotalDrlScore,
  isActivityDrlAllowed,
  isActivityEligibleForWidget,
  recomputeDrlGroups,
  reconcileKconCalendar,
} from './kconEngine.js';
import {
  runLiveGoogleCalendarSync,
  syncKconSecondaryCalendarServer,
} from './googleCalendarSync.js';
import {
  addMinutesIso,
  formatCountdown,
  formatEventRange,
  formatTimeHM,
} from './timeUtils.js';
import {
  AppError,
  assertPlainObject,
  parseStrictFiniteNumber,
  parseValidIsoTimestamp,
  validateCreateActivityInput,
  validateUpdateActivityInput,
} from './validation.js';

export interface ActivityFilterQuery {
  status?: string;
  drlGroupId?: string;
  topic?: string;
  includeCompletedDrl?: string;
  eligibleOnly?: string;
  semester?: string;
  drsStatus?: string;
  unitCode?: string;
  criteriaCode?: string;
  greenCampusOnly?: string;
  search?: string;
}

export class KconService {
  private readonly uehProvider: UehProvider;
  private googleAccessToken: string | null = null;
  private googleRefreshToken: string | null = null;

  constructor(
    private readonly db: KconDatabase,
    private readonly sse: SseBroker,
    uehProvider?: UehProvider,
  ) {
    this.uehProvider = uehProvider ?? createUehProvider(process.env);
  }

  setGoogleOAuthTokens(accessToken: string | null, refreshToken?: string | null): void {
    this.googleAccessToken = accessToken ? accessToken.trim() : null;
    if (refreshToken !== undefined) {
      this.googleRefreshToken = refreshToken ? refreshToken.trim() : null;
    }
  }

  private async refreshGoogleAccessToken(): Promise<string | null> {
    const refreshToken = this.googleRefreshToken;
    const clientId = (
      process.env.GOOGLE_OAUTH_CLIENT_ID ||
      process.env.GOOGLE_CLIENT_ID ||
      ''
    ).trim();
    const clientSecret = (
      process.env.GOOGLE_OAUTH_CLIENT_SECRET ||
      process.env.GOOGLE_CLIENT_SECRET ||
      ''
    ).trim();
    if (!refreshToken || !clientId || !clientSecret) return null;

    try {
      const res = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          refresh_token: refreshToken,
          client_id: clientId,
          client_secret: clientSecret,
          grant_type: 'refresh_token',
        }).toString(),
      });
      const json = (await res.json().catch(() => ({}))) as { access_token?: string };
      if (res.ok && json.access_token) {
        this.googleAccessToken = json.access_token;
        return json.access_token;
      }
      return null;
    } catch {
      return null;
    }
  }

  private effectiveNowIso(auth?: AuthState): string {
    const currentAuth = auth ?? this.db.getAuth();
    if (currentAuth.mode === 'google' && currentAuth.connected) {
      return new Date().toISOString();
    }
    return this.db.referenceNow;
  }

  getState(): KconStateSnapshot {
    const auth = this.db.getAuth();
    const drlGroups = this.db.getDrlGroups();
    const personalEvents = this.db.getPersonalEvents();
    const activities = this.db.getActivities();
    const notifications = this.db.getNotifications();
    const kconCalendarEvents = this.db.getCalendarEvents();
    return {
      auth,
      drlGroups,
      personalEvents,
      activities,
      notifications,
      kconCalendarEvents,
      totalDrlScore: getTotalDrlScore(drlGroups),
      baseCompletedCount: this.db.getBaseCompletedCount(),
      referenceNow: this.effectiveNowIso(auth),
    };
  }

  getAuth(): AuthState {
    return this.db.getAuth();
  }

  getUehProviderStatus(): UehProviderStatus {
    return this.uehProvider.getStatus();
  }

  private parsePersonalEventsInput(
    rawEvents: unknown,
    sourceMode: AuthMode,
  ): PersonalEvent[] {
    if (!Array.isArray(rawEvents)) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'Trường "personalEvents" phải là một mảng các sự kiện lịch cá nhân.',
      );
    }
    return rawEvents.map((ev, idx) => {
      const item = assertPlainObject(ev, `Sự kiện lịch cá nhân #${idx + 1}`);
      const startAt = parseValidIsoTimestamp(
        item.startAt,
        `Thời gian bắt đầu (startAt) của sự kiện #${idx + 1}`,
      );
      const endAt = parseValidIsoTimestamp(
        item.endAt,
        `Thời gian kết thúc (endAt) của sự kiện #${idx + 1}`,
      );
      const startMs = new Date(startAt).getTime();
      const endMs = new Date(endAt).getTime();
      if (startMs >= endMs) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          `Sự kiện lịch cá nhân #${idx + 1} phải có thời gian kết thúc sau thời gian bắt đầu.`,
        );
      }
      return {
        id:
          typeof item.id === 'string' && item.id.trim()
            ? item.id.trim()
            : `pe-sync-${idx}-${Date.now()}`,
        title:
          typeof item.title === 'string' && item.title.trim()
            ? item.title.trim()
            : '(Lịch cá nhân)',
        startAt,
        endAt,
        source: sourceMode,
      };
    });
  }

  async loginUeh(rawBody: unknown): Promise<{
    auth: AuthState;
    message: string;
    personalEvents?: PersonalEvent[];
    activities?: KconActivity[];
    kconCalendarEvents?: KconCalendarEvent[];
  }> {
    const input = assertPlainObject(rawBody);
    const identity = await this.uehProvider.verifyStudentAuth({
      idToken: input.idToken,
      accessToken: input.accessToken,
      email: input.email,
      fullName: input.fullName,
      userName: input.userName,
    });

    const calendarConnected = input.calendarConnected === true;
    const hasPersonalEvents = input.personalEvents !== undefined;
    const nextMode: AuthMode = calendarConnected ? 'google' : 'ueh';
    if (typeof input.accessToken === 'string' && input.accessToken.trim()) {
      this.googleAccessToken = input.accessToken.trim();
    }
    const parsedPersonal = hasPersonalEvents
      ? this.parsePersonalEventsInput(input.personalEvents, nextMode)
      : null;

    const result = this.db.inTransaction(() => {
      const current = this.db.getAuth();
      const tsNow = new Date().toISOString();
      const nextCalId =
        typeof input.kconCalendarId === 'string' && input.kconCalendarId.trim()
          ? input.kconCalendarId.trim()
          : current.kconCalendarId;
      const nextErr =
        typeof input.lastError === 'string' && input.lastError.trim()
          ? input.lastError.trim()
          : null;
      const nextAuth: AuthState = {
        ...current,
        mode: nextMode,
        connected: calendarConnected,
        kconCalendarId: nextCalId,
        lastSyncAt: calendarConnected ? tsNow : current.lastSyncAt,
        syncing: false,
        isSignedIn: true,
        role: 'student',
        userName: identity.userName,
        userEmail: identity.email,
        studentId: identity.studentId,
        lastError: nextErr,
        syncStatusText: calendarConnected ? 'Đã kết nối' : 'Chưa kết nối',
      };

      this.db.saveAuth(nextAuth);

      if (parsedPersonal !== null) {
        this.db.replacePersonalEvents(parsedPersonal);
      }

      if (calendarConnected || parsedPersonal !== null) {
        const personalEvents = parsedPersonal ?? this.db.getPersonalEvents();
        const drlGroups = this.db.getDrlGroups();
        const existingActs = this.db.getActivities();
        const withConflicts = computeConflictsForActivities(existingActs, personalEvents);
        const existingCal = this.db.getCalendarEvents();
        const reconciled = reconcileKconCalendar(
          withConflicts,
          drlGroups,
          existingCal,
          this.effectiveNowIso(nextAuth),
          nextMode,
        );
        this.db.replaceActivities(reconciled.activities);
        this.db.replaceCalendarEvents(reconciled.calendarEvents);
        return {
          auth: nextAuth,
          personalEvents,
          activities: reconciled.activities,
          kconCalendarEvents: reconciled.calendarEvents,
        };
      }

      return { auth: nextAuth };
    });

    const ts = new Date().toISOString();
    this.sse.broadcast('auth_updated', { auth: result.auth, timestamp: ts });
    if (result.kconCalendarEvents) {
      this.sse.broadcast('calendar_synced', {
        auth: result.auth,
        kconCalendarEvents: result.kconCalendarEvents,
        timestamp: ts,
      });
    }
    this.sse.broadcast('state_updated', { reason: 'auth_updated', timestamp: ts });

    return {
      ...result,
      message: calendarConnected
        ? 'Đã đăng nhập UEH & kết nối Google Calendar'
        : 'Đã đăng nhập tài khoản sinh viên UEH',
    };
  }

  async importUehIcsTimetable(rawBody: unknown): Promise<{
    importedCount: number;
    personalEvents: PersonalEvent[];
    activities: KconActivity[];
    kconCalendarEvents: KconCalendarEvent[];
  }> {
    const body = assertPlainObject(rawBody);
    if (typeof body.icsText !== 'string' || !body.icsText.trim()) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'Vui lòng cung cấp chuỗi nội dung tệp lịch .ics (icsText).',
      );
    }

    const importedEvents = await this.uehProvider.fetchTimetable({
      icsText: body.icsText,
    });

    const result = this.db.inTransaction(() => {
      const currentAuth = this.db.getAuth();
      this.db.replacePersonalEvents(importedEvents);

      const drlGroups = this.db.getDrlGroups();
      const existingActs = this.db.getActivities();
      const withConflicts = computeConflictsForActivities(existingActs, importedEvents);
      const existingCal = this.db.getCalendarEvents();
      const reconciled = reconcileKconCalendar(
        withConflicts,
        drlGroups,
        existingCal,
        this.effectiveNowIso(currentAuth),
        currentAuth.mode,
      );

      this.db.replaceActivities(reconciled.activities);
      this.db.replaceCalendarEvents(reconciled.calendarEvents);

      const nextAuth: AuthState = {
        ...currentAuth,
        lastSyncAt: new Date().toISOString(),
        syncing: false,
        lastError: null,
        syncStatusText: `Đã nhập lịch học UEH (.ics · ${importedEvents.length} buổi học)`,
      };
      this.db.saveAuth(nextAuth);

      return {
        auth: nextAuth,
        importedCount: importedEvents.length,
        personalEvents: importedEvents,
        activities: reconciled.activities,
        kconCalendarEvents: reconciled.calendarEvents,
      };
    });

    const ts = new Date().toISOString();
    this.sse.broadcast('calendar_synced', {
      auth: result.auth,
      kconCalendarEvents: result.kconCalendarEvents,
      timestamp: ts,
    });
    this.sse.broadcast('auth_updated', { auth: result.auth, timestamp: ts });
    this.sse.broadcast('state_updated', { reason: 'calendar_synced', timestamp: ts });

    return {
      importedCount: result.importedCount,
      personalEvents: result.personalEvents,
      activities: result.activities,
      kconCalendarEvents: result.kconCalendarEvents,
    };
  }

  loginBtc(rawBody: unknown): {
    auth: AuthState;
    message: string;
  } {
    const input = assertPlainObject(rawBody);
    if (
      input.department !== undefined &&
      input.department !== null &&
      typeof input.department !== 'string'
    ) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Tên đơn vị BTC phải là chuỗi ký tự.');
    }
    const dept = String(input.department ?? '').trim() || DEFAULT_BTC_DEPARTMENT;
    const current = this.db.getAuth();
    const nextAuth: AuthState = {
      ...current,
      isSignedIn: true,
      role: 'btc',
      btcDepartment: dept,
      userName: dept,
      userEmail: 'btc@ueh.edu.vn',
      lastError: null,
    };

    this.db.saveAuth(nextAuth);
    const ts = new Date().toISOString();
    this.sse.broadcast('auth_updated', { auth: nextAuth, timestamp: ts });
    this.sse.broadcast('state_updated', { reason: 'auth_updated', timestamp: ts });

    return {
      auth: nextAuth,
      message: 'Đã đăng nhập cổng Ban tổ chức KQM',
    };
  }

  logout(): { auth: AuthState; message: string } {
    this.googleAccessToken = null;
    this.googleRefreshToken = null;
    const current = this.db.getAuth();
    const nextAuth: AuthState = {
      ...current,
      mode: 'ueh',
      connected: false,
      isSignedIn: false,
      role: 'student',
      userName: 'Sinh viên UEH',
      userEmail: '',
      lastError: null,
      syncStatusText: 'Sẵn sàng đồng bộ Google Calendar UEH',
    };

    this.db.saveAuth(nextAuth);
    const ts = new Date().toISOString();
    this.sse.broadcast('auth_updated', { auth: nextAuth, timestamp: ts });
    this.sse.broadcast('state_updated', { reason: 'auth_updated', timestamp: ts });

    return {
      auth: nextAuth,
      message: 'Đã đăng xuất khỏi phiên KCON',
    };
  }

  listActivities(query: ActivityFilterQuery): KconActivity[] {
    const drlGroups = this.db.getDrlGroups();
    let list = this.db.getActivities();

    if (query.eligibleOnly === 'true') {
      const refNowMs = new Date(this.effectiveNowIso()).getTime();
      list = list
        .filter((a) => isActivityEligibleForWidget(a, drlGroups))
        .sort((a, b) => {
          const aExp = new Date(a.regDeadlineAt).getTime() <= refNowMs ? 1 : 0;
          const bExp = new Date(b.regDeadlineAt).getTime() <= refNowMs ? 1 : 0;
          if (aExp !== bExp) return aExp - bExp;
          return new Date(a.regDeadlineAt).getTime() - new Date(b.regDeadlineAt).getTime();
        });
    }

    if (query.status && query.status !== 'all') {
      list = list.filter((a) => a.userStatus === query.status);
    }

    if (query.drlGroupId && query.drlGroupId !== 'all') {
      list = list.filter((a) => a.drlGroupId === query.drlGroupId);
    }

    if (query.topic && query.topic !== 'all') {
      list = list.filter((a) => a.topic === query.topic);
    }

    if (query.includeCompletedDrl === 'false') {
      list = list.filter((a) => isActivityDrlAllowed(a, drlGroups, false));
    }

    if (query.semester && query.semester !== 'all') {
      list = list.filter((a) => a.semester === query.semester);
    }

    if (query.drsStatus && query.drsStatus !== 'all') {
      list = list.filter((a) => a.drsStatus === query.drsStatus);
    }

    if (query.unitCode && query.unitCode !== 'all') {
      list = list.filter((a) => a.unitCode === query.unitCode);
    }

    if (query.criteriaCode && query.criteriaCode !== 'all') {
      const code = query.criteriaCode.trim();
      list = list.filter(
        (a) =>
          (a.drsCriteriaCodes?.includes(code) ?? false) ||
          (a.greenCampusCodes?.includes(code) ?? false),
      );
    }

    if (query.greenCampusOnly === 'true') {
      list = list.filter((a) => (a.greenCampusCodes?.length ?? 0) > 0);
    }

    if (query.search && query.search.trim()) {
      const q = query.search.trim().toLowerCase();
      list = list.filter((a) => {
        const haystacks = [
          a.title,
          a.shortTitle,
          a.activityCode ?? '',
          a.organizer,
          a.topic,
          ...(a.drsCriteriaCodes ?? []),
          ...(a.greenCampusCodes ?? []),
        ];
        return haystacks.some((h) => h.toLowerCase().includes(q));
      });
    }

    return list;
  }

  createActivity(rawBody: unknown): {
    activity: KconActivity;
    notification: KconNotification | null;
    kconCalendarEvents: KconCalendarEvent[];
  } {
    const body = assertPlainObject(rawBody);
    const auth = this.db.getAuth();
    const drlGroups = this.db.getDrlGroups();
    const validGroupIds = new Set(drlGroups.map((g) => g.id));
    const input = validateCreateActivityInput(body, validGroupIds, this.effectiveNowIso(auth));

    const id = `ev-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
    const eventEndAt = addMinutesIso(input.eventStartAt, input.durationMinutes);

    const draftAct: KconActivity = {
      id,
      title: input.title,
      shortTitle: input.shortTitle || input.title.slice(0, 32),
      organizer: input.organizer,
      topic: input.topic,
      publishedAt: input.publishedAt || this.effectiveNowIso(auth),
      regOpenAt: input.regOpenAt,
      regDeadlineAt: input.regDeadlineAt,
      eventStartAt: input.eventStartAt,
      durationMinutes: input.durationMinutes,
      eventEndAt,
      location: input.location,
      regUrl: input.regUrl,
      description: input.description,
      benefits: input.benefits,
      drlGroupId: input.drlGroupId,
      drlPoints: input.drlPoints,
      userStatus: 'suggested',
      registeredClicked: false,
      hasConflict: false,
      conflictSummary: 'Trống lịch học',
      gcalRegOpenEventId: null,
      gcalEventId: null,
      lastSyncedSig: null,
      lastSyncedRegOpenSig: null,
      previousScheduleText: null,
      ...(input.activityCode !== undefined ? { activityCode: input.activityCode } : {}),
      ...(input.semester !== undefined ? { semester: input.semester } : {}),
      ...(input.unitCode !== undefined ? { unitCode: input.unitCode } : {}),
      ...(input.drsStatus !== undefined ? { drsStatus: input.drsStatus } : {}),
      ...(input.drsCriteriaCodes !== undefined
        ? { drsCriteriaCodes: input.drsCriteriaCodes }
        : {}),
      ...(input.greenCampusCodes !== undefined
        ? { greenCampusCodes: input.greenCampusCodes }
        : {}),
    };

    const result = this.db.inTransaction(() => {
      const personalEvents = this.db.getPersonalEvents();
      const existingActs = this.db.getActivities();
      const existingCal = this.db.getCalendarEvents();

      const withConflicts = computeConflictsForActivities(
        [draftAct, ...existingActs],
        personalEvents,
      );
      const reconciled = reconcileKconCalendar(
        withConflicts,
        drlGroups,
        existingCal,
        this.effectiveNowIso(auth),
        auth.mode,
      );

      this.db.replaceActivities(reconciled.activities);
      this.db.replaceCalendarEvents(reconciled.calendarEvents);

      const savedAct = reconciled.activities.find((a) => a.id === id)!;
      const grp = getDrlGroup(drlGroups, savedAct.drlGroupId);
      const drlAllowed = !grp.done || grp.overrideSuggest;

      let emittedNotif: KconNotification | null = null;
      if (!savedAct.hasConflict && drlAllowed) {
        emittedNotif = {
          id: `notif-open-${savedAct.id}`,
          type: 'new_open',
          tabLabel: `Mở đơn: ${savedAct.shortTitle.slice(0, 14)}`,
          activityId: savedAct.id,
          groupId: savedAct.drlGroupId,
          pendingStartAt: null,
          pendingLocation: null,
          dino: '/mascots/dino-yellow-alert.png',
          meta: `KCON · Mở đơn mới · ${grp.shortName} (+${savedAct.drlPoints}đ)`,
          title: `${savedAct.shortTitle} vừa mở đơn đăng ký!`,
          desc: `${formatEventRange(savedAct.eventStartAt, savedAct.eventEndAt)} · ${savedAct.location} (Trống lịch học). Đã ghi ngày mở đơn vào "${GCAL_CALENDAR_NAME}".`,
          yesLabel: '+ Tham gia',
          noLabel: '− Bỏ qua',
          timeLabel: 'vừa xong',
          resolved: null,
          createdAt: new Date().toISOString(),
        };
        this.db.prependNotification(emittedNotif);
      }

      return {
        activity: savedAct,
        notification: emittedNotif,
        kconCalendarEvents: reconciled.calendarEvents,
      };
    });

    const ts = new Date().toISOString();
    this.sse.broadcast('activity_created', { activity: result.activity, timestamp: ts });
    if (result.notification) {
      this.sse.broadcast('notification', { notification: result.notification, timestamp: ts });
    }
    this.sse.broadcast('calendar_synced', {
      auth,
      kconCalendarEvents: result.kconCalendarEvents,
      timestamp: ts,
    });
    this.sse.broadcast('state_updated', { reason: 'activity_created', timestamp: ts });

    return result;
  }

  updateActivity(id: string, rawBody: unknown): {
    activity: KconActivity;
    notification: KconNotification | null;
    kconCalendarEvents: KconCalendarEvent[];
  } {
    const body = assertPlainObject(rawBody);
    const auth = this.db.getAuth();
    const drlGroups = this.db.getDrlGroups();
    const validGroupIds = new Set(drlGroups.map((g) => g.id));

    const result = this.db.inTransaction(() => {
      const existingActs = this.db.getActivities();
      const target = existingActs.find((a) => a.id === id);
      if (!target) {
        throw new AppError(404, 'NOT_FOUND', `Không tìm thấy hoạt động "${id}".`);
      }

      const patch = validateUpdateActivityInput(body, target, validGroupIds);
      const oldScheduleText = `${formatEventRange(target.eventStartAt, target.eventEndAt)} · ${target.location}`;
      const wasSaved = target.userStatus === 'saved';

      const nextDuration = patch.durationMinutes ?? target.durationMinutes;
      const nextStart = patch.eventStartAt ?? target.eventStartAt;
      const nextEnd = addMinutesIso(nextStart, nextDuration);
      const nextLocation = patch.location ?? target.location;

      const scheduleChanged =
        nextStart !== target.eventStartAt ||
        nextDuration !== target.durationMinutes ||
        nextLocation !== target.location;

      const updatedTarget: KconActivity = {
        ...target,
        ...patch,
        eventStartAt: nextStart,
        durationMinutes: nextDuration,
        eventEndAt: nextEnd,
        location: nextLocation,
        previousScheduleText:
          wasSaved && scheduleChanged ? oldScheduleText : target.previousScheduleText,
      };

      const personalEvents = this.db.getPersonalEvents();
      const existingCal = this.db.getCalendarEvents();
      const nextActs = existingActs.map((a) => (a.id === id ? updatedTarget : a));
      const withConflicts = computeConflictsForActivities(nextActs, personalEvents);
      const reconciled = reconcileKconCalendar(
        withConflicts,
        drlGroups,
        existingCal,
        this.effectiveNowIso(auth),
        auth.mode,
      );

      this.db.replaceActivities(reconciled.activities);
      this.db.replaceCalendarEvents(reconciled.calendarEvents);

      const finalAct = reconciled.activities.find((a) => a.id === id)!;
      let emittedNotif: KconNotification | null = null;

      if (wasSaved && scheduleChanged) {
        const newScheduleText = `${formatEventRange(finalAct.eventStartAt, finalAct.eventEndAt)} · ${finalAct.location}`;
        emittedNotif = {
          id: `notif-sched-${finalAct.id}-${Date.now()}`,
          type: 'schedule_change',
          tabLabel: `Đổi lịch: ${finalAct.shortTitle.slice(0, 12)}`,
          activityId: finalAct.id,
          groupId: finalAct.drlGroupId,
          pendingStartAt: null,
          pendingLocation: null,
          dino: '/mascots/dino-lavender-study.png',
          meta: 'KCON · BTC vừa chỉnh sửa lịch',
          title: `${finalAct.shortTitle} đổi sang ${newScheduleText}`,
          desc: `Lịch cũ: ${oldScheduleText}. Bạn vẫn giữ lịch tham gia chứ?`,
          yesLabel: 'Giữ vẫn tham gia',
          noLabel: 'Bận rồi',
          timeLabel: 'vừa xong',
          resolved: null,
          createdAt: new Date().toISOString(),
        };
        this.db.prependNotification(emittedNotif);
      }

      return {
        activity: finalAct,
        notification: emittedNotif,
        kconCalendarEvents: reconciled.calendarEvents,
      };
    });

    const ts = new Date().toISOString();
    this.sse.broadcast('activity_updated', {
      activity: result.activity,
      action: 'edit',
      timestamp: ts,
    });
    if (result.notification) {
      this.sse.broadcast('notification', { notification: result.notification, timestamp: ts });
    }
    this.sse.broadcast('calendar_synced', {
      auth,
      kconCalendarEvents: result.kconCalendarEvents,
      timestamp: ts,
    });
    this.sse.broadcast('state_updated', { reason: 'activity_updated', timestamp: ts });

    return result;
  }

  deleteActivity(id: string): {
    deletedId: string;
    kconCalendarEvents: KconCalendarEvent[];
  } {
    const auth = this.db.getAuth();
    const drlGroups = this.db.getDrlGroups();

    const result = this.db.inTransaction(() => {
      const existingActs = this.db.getActivities();
      if (!existingActs.some((a) => a.id === id)) {
        throw new AppError(404, 'NOT_FOUND', `Không tìm thấy hoạt động "${id}".`);
      }

      const remaining = existingActs.filter((a) => a.id !== id);
      const existingCal = this.db.getCalendarEvents();
      const reconciled = reconcileKconCalendar(
        remaining,
        drlGroups,
        existingCal,
        this.effectiveNowIso(auth),
        auth.mode,
      );

      this.db.replaceActivities(reconciled.activities);
      this.db.replaceCalendarEvents(reconciled.calendarEvents);

      return {
        deletedId: id,
        kconCalendarEvents: reconciled.calendarEvents,
      };
    });

    const ts = new Date().toISOString();
    this.sse.broadcast('activity_deleted', { id, timestamp: ts });
    this.sse.broadcast('calendar_synced', {
      auth,
      kconCalendarEvents: result.kconCalendarEvents,
      timestamp: ts,
    });
    this.sse.broadcast('state_updated', { reason: 'activity_deleted', timestamp: ts });

    return result;
  }

  private changeActivityStatus(
    id: string,
    action: 'commit' | 'skip' | 'restore' | 'register',
  ): {
    activity: KconActivity;
    kconCalendarEvents: KconCalendarEvent[];
  } {
    const auth = this.db.getAuth();
    const drlGroups = this.db.getDrlGroups();

    const result = this.db.inTransaction(() => {
      const existingActs = this.db.getActivities();
      const target = existingActs.find((a) => a.id === id);
      if (!target) {
        throw new AppError(404, 'NOT_FOUND', `Không tìm thấy hoạt động "${id}".`);
      }

      const updatedTarget: KconActivity = {
        ...target,
        userStatus:
          action === 'commit'
            ? 'saved'
            : action === 'skip'
              ? 'skipped'
              : action === 'restore'
                ? 'suggested'
                : target.userStatus,
        registeredClicked: action === 'register' ? true : target.registeredClicked,
      };

      const nextActs = existingActs.map((a) => (a.id === id ? updatedTarget : a));
      const existingCal = this.db.getCalendarEvents();
      const reconciled = reconcileKconCalendar(
        nextActs,
        drlGroups,
        existingCal,
        this.effectiveNowIso(auth),
        auth.mode,
      );

      this.db.replaceActivities(reconciled.activities);
      this.db.replaceCalendarEvents(reconciled.calendarEvents);

      return {
        activity: reconciled.activities.find((a) => a.id === id)!,
        kconCalendarEvents: reconciled.calendarEvents,
      };
    });

    const ts = new Date().toISOString();
    this.sse.broadcast('activity_updated', {
      activity: result.activity,
      action,
      timestamp: ts,
    });
    this.sse.broadcast('calendar_synced', {
      auth,
      kconCalendarEvents: result.kconCalendarEvents,
      timestamp: ts,
    });
    this.sse.broadcast('state_updated', { reason: 'activity_updated', timestamp: ts });

    if (this.googleAccessToken && auth.connected) {
      void syncKconSecondaryCalendarServer(
        this.googleAccessToken,
        auth.kconCalendarName || GCAL_CALENDAR_NAME,
        result.kconCalendarEvents,
        auth.kconCalendarId,
      ).then((syncRes) => {
        if (syncRes.kconCalendarId && syncRes.kconCalendarId !== auth.kconCalendarId) {
          this.db.saveAuth({ ...this.db.getAuth(), kconCalendarId: syncRes.kconCalendarId });
        }
      });
    }

    return result;
  }

  commitActivity(id: string) {
    return this.changeActivityStatus(id, 'commit');
  }

  skipActivity(id: string) {
    return this.changeActivityStatus(id, 'skip');
  }

  restoreActivity(id: string) {
    return this.changeActivityStatus(id, 'restore');
  }

  registerActivity(id: string) {
    const res = this.changeActivityStatus(id, 'register');
    return {
      activity: res.activity,
      regUrl: res.activity.regUrl,
    };
  }

  emitDeadlinePush(id: string): { notification: KconNotification } {
    const act = this.db.getActivityById(id);
    if (!act) {
      throw new AppError(404, 'NOT_FOUND', `Không tìm thấy hoạt động "${id}".`);
    }
    const drlGroups = this.db.getDrlGroups();
    const grp = getDrlGroup(drlGroups, act.drlGroupId);
    const cd = formatCountdown(act.regDeadlineAt, this.effectiveNowIso());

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

    this.db.prependNotification(notif);
    const ts = new Date().toISOString();
    this.sse.broadcast('notification', { notification: notif, timestamp: ts });
    this.sse.broadcast('state_updated', { reason: 'activity_updated', timestamp: ts });

    return { notification: notif };
  }

  updateDrlGroup(
    groupId: string,
    rawBody: unknown,
  ): {
    group: DrlGroup;
    drlGroups: DrlGroup[];
    totalDrlScore: number;
    eligibleActivityIds: string[];
    notification: KconNotification | null;
    kconCalendarEvents: KconCalendarEvent[];
  } {
    const body = assertPlainObject(rawBody);
    if (body.score === undefined && body.overrideSuggest === undefined) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'Cần cung cấp "score" hoặc "overrideSuggest" để cập nhật mục ĐRL.',
      );
    }

    const parsedScore =
      body.score !== undefined
        ? parseStrictFiniteNumber(body.score, 'Điểm ĐRL')
        : undefined;

    if (body.overrideSuggest !== undefined && typeof body.overrideSuggest !== 'boolean') {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'Giá trị "overrideSuggest" phải là boolean (true/false).',
      );
    }

    const auth = this.db.getAuth();
    const result = this.db.inTransaction(() => {
      const currentGroups = this.db.getDrlGroups();
      const target = currentGroups.find((g) => g.id === groupId);
      if (!target) {
        throw new AppError(404, 'NOT_FOUND', `Không tìm thấy mục ĐRL "${groupId}".`);
      }

      const patchedGroups = currentGroups.map((g) => {
        if (g.id !== groupId) return g;
        return {
          ...g,
          score: parsedScore !== undefined ? parsedScore : g.score,
          overrideSuggest:
            body.overrideSuggest !== undefined
              ? (body.overrideSuggest as boolean)
              : g.overrideSuggest,
        };
      });

      const { groups: nextGroups, newlyCappedGroups } = recomputeDrlGroups(patchedGroups);
      this.db.saveDrlGroups(nextGroups);

      let emittedNotif: KconNotification | null = null;
      for (const capped of newlyCappedGroups) {
        emittedNotif = {
          id: `notif-cap-${capped.id}-${Date.now()}`,
          type: 'drl_cap',
          tabLabel: `Đủ ${capped.shortName}`,
          activityId: null,
          groupId: capped.id,
          pendingStartAt: null,
          pendingLocation: null,
          dino: '/mascots/dino-celebrate.png',
          meta: 'KCON · Tiến độ ĐRL trên DRS',
          title: `Chúc mừng! Bạn đã đủ điểm nhóm ${capped.name} ✓`,
          desc: `KCON tạm ngưng gợi ý hoạt động nhóm ${capped.name} để bạn tập trung các mục còn thiếu.`,
          yesLabel: 'Xem bảng ĐRL',
          noLabel: 'Vẫn nhận gợi ý',
          timeLabel: 'vừa xong',
          resolved: null,
          createdAt: new Date().toISOString(),
        };
        this.db.prependNotification(emittedNotif);
      }

      const acts = this.db.getActivities();
      const existingCal = this.db.getCalendarEvents();
      const reconciled = reconcileKconCalendar(
        acts,
        nextGroups,
        existingCal,
        this.effectiveNowIso(auth),
        auth.mode,
      );
      this.db.replaceActivities(reconciled.activities);
      this.db.replaceCalendarEvents(reconciled.calendarEvents);

      const updatedGroup = nextGroups.find((g) => g.id === groupId)!;
      const eligibleActivityIds = reconciled.activities
        .filter((a) => isActivityEligibleForWidget(a, nextGroups))
        .map((a) => a.id);

      return {
        group: updatedGroup,
        drlGroups: nextGroups,
        totalDrlScore: getTotalDrlScore(nextGroups),
        eligibleActivityIds,
        notification: emittedNotif,
        kconCalendarEvents: reconciled.calendarEvents,
      };
    });

    const ts = new Date().toISOString();
    this.sse.broadcast('drl_updated', {
      group: result.group,
      drlGroups: result.drlGroups,
      totalDrlScore: result.totalDrlScore,
      timestamp: ts,
    });
    if (result.notification) {
      this.sse.broadcast('notification', { notification: result.notification, timestamp: ts });
    }
    this.sse.broadcast('calendar_synced', {
      auth,
      kconCalendarEvents: result.kconCalendarEvents,
      timestamp: ts,
    });
    this.sse.broadcast('state_updated', { reason: 'drl_updated', timestamp: ts });

    return result;
  }

  async syncCalendar(rawBody: unknown): Promise<{
    auth: AuthState;
    personalEvents: PersonalEvent[];
    activities: KconActivity[];
    kconCalendarEvents: KconCalendarEvent[];
    pushedCount?: number;
    syncedPrimaryCount?: number;
  }> {
    const body = rawBody === undefined ? {} : assertPlainObject(rawBody);
    const currentAuthSnapshot = this.db.getAuth();
    let nextMode: AuthMode =
      body.mode === 'google' ? 'google' : body.mode === 'ueh' ? 'ueh' : currentAuthSnapshot.mode;
    let nextConnected =
      body.connected !== undefined ? Boolean(body.connected) : currentAuthSnapshot.connected;

    if (typeof body.accessToken === 'string' && body.accessToken.trim()) {
      this.googleAccessToken = body.accessToken.trim();
    }

    if (body.connected === false) {
      this.googleAccessToken = null;
      this.googleRefreshToken = null;
    }

    let validatedPersonalFromBody: PersonalEvent[] | undefined;
    if (body.personalEvents !== undefined) {
      validatedPersonalFromBody = this.parsePersonalEventsInput(body.personalEvents, nextMode);
    }

    let liveCalendarId: string | null | undefined =
      typeof body.kconCalendarId === 'string' && body.kconCalendarId.trim()
        ? body.kconCalendarId.trim()
        : body.kconCalendarId === null
          ? null
          : undefined;
    let liveError: string | null | undefined =
      typeof body.lastError === 'string' && body.lastError.trim()
        ? body.lastError.trim()
        : body.lastError === null
          ? null
          : undefined;
    let pushedCount = 0;

    if (
      nextConnected &&
      this.googleAccessToken &&
      validatedPersonalFromBody === undefined &&
      liveError === undefined
    ) {
      let tokenToUse = this.googleAccessToken;
      let syncRes = await runLiveGoogleCalendarSync({
        accessToken: tokenToUse,
        calendarName: currentAuthSnapshot.kconCalendarName || GCAL_CALENDAR_NAME,
        kconEvents: this.db.getCalendarEvents(),
        knownCalendarId: currentAuthSnapshot.kconCalendarId,
      });

      if (syncRes.error && /401|hết hạn/i.test(syncRes.error)) {
        const refreshed = await this.refreshGoogleAccessToken();
        if (refreshed) {
          tokenToUse = refreshed;
          syncRes = await runLiveGoogleCalendarSync({
            accessToken: tokenToUse,
            calendarName: currentAuthSnapshot.kconCalendarName || GCAL_CALENDAR_NAME,
            kconEvents: this.db.getCalendarEvents(),
            knownCalendarId: currentAuthSnapshot.kconCalendarId,
          });
        }
      }

      nextMode = 'google';
      if (syncRes.personalEvents) {
        validatedPersonalFromBody = syncRes.personalEvents;
      }
      if (syncRes.kconCalendarId) {
        liveCalendarId = syncRes.kconCalendarId;
      }
      pushedCount = syncRes.pushedCount;
      liveError = syncRes.error;
    }

    const result = this.db.inTransaction(() => {
      const currentAuth = this.db.getAuth();
      let personalEvents = this.db.getPersonalEvents();
      if (validatedPersonalFromBody !== undefined) {
        personalEvents = validatedPersonalFromBody;
        this.db.replacePersonalEvents(personalEvents);
      }

      const drlGroups = this.db.getDrlGroups();
      const existingActs = this.db.getActivities();
      const withConflicts = computeConflictsForActivities(existingActs, personalEvents);

      const nowIso =
        nextMode === 'google' && nextConnected ? new Date().toISOString() : this.db.referenceNow;

      const existingCal = this.db.getCalendarEvents();
      const reconciled = reconcileKconCalendar(
        withConflicts,
        drlGroups,
        existingCal,
        nowIso,
        nextMode,
      );

      this.db.replaceActivities(reconciled.activities);
      this.db.replaceCalendarEvents(reconciled.calendarEvents);

      const nextErr = liveError !== undefined ? liveError : null;
      const nextCalId =
        liveCalendarId !== undefined
          ? liveCalendarId
          : nextConnected
            ? currentAuth.kconCalendarId
            : null;
      const nextAuth: AuthState = {
        ...currentAuth,
        mode: nextMode,
        connected: nextConnected,
        kconCalendarId: nextCalId,
        lastSyncAt: new Date().toISOString(),
        syncing: false,
        lastError: nextErr,
        syncStatusText: !nextConnected
          ? 'Chưa kết nối'
          : nextErr
            ? 'Lỗi đồng bộ Google Calendar'
            : 'Đã kết nối',
      };
      this.db.saveAuth(nextAuth);

      return {
        auth: nextAuth,
        personalEvents,
        activities: reconciled.activities,
        kconCalendarEvents: reconciled.calendarEvents,
        pushedCount,
        syncedPrimaryCount: personalEvents.length,
      };
    });

    const ts = new Date().toISOString();
    this.sse.broadcast('calendar_synced', {
      auth: result.auth,
      kconCalendarEvents: result.kconCalendarEvents,
      timestamp: ts,
    });
    this.sse.broadcast('auth_updated', { auth: result.auth, timestamp: ts });
    this.sse.broadcast('state_updated', { reason: 'calendar_synced', timestamp: ts });

    return result;
  }

  deleteCalendarEvent(eventId: string): {
    deletedEventId: string;
    activity: KconActivity | null;
    kconCalendarEvents: KconCalendarEvent[];
  } {
    const auth = this.db.getAuth();
    const drlGroups = this.db.getDrlGroups();

    const result = this.db.inTransaction(() => {
      const existingCal = this.db.getCalendarEvents();
      const targetEv = existingCal.find((ce) => ce.id === eventId);
      if (!targetEv) {
        throw new AppError(404, 'NOT_FOUND', `Không tìm thấy sự kiện lịch "${eventId}".`);
      }

      const existingActs = this.db.getActivities();
      const nextActs = existingActs.map((act) => {
        if (act.id !== targetEv.activityId) return act;
        return {
          ...act,
          userStatus: 'skipped' as const,
          gcalEventId: null,
          gcalRegOpenEventId: null,
        };
      });

      const remainingCal = existingCal.filter((ce) => ce.id !== eventId);
      const reconciled = reconcileKconCalendar(
        nextActs,
        drlGroups,
        remainingCal,
        this.effectiveNowIso(auth),
        auth.mode,
      );

      this.db.replaceActivities(reconciled.activities);
      this.db.replaceCalendarEvents(reconciled.calendarEvents);

      const updatedAct = reconciled.activities.find((a) => a.id === targetEv.activityId) ?? null;

      return {
        deletedEventId: eventId,
        activity: updatedAct,
        kconCalendarEvents: reconciled.calendarEvents,
      };
    });

    const ts = new Date().toISOString();
    if (result.activity) {
      this.sse.broadcast('activity_updated', {
        activity: result.activity,
        action: 'skip',
        timestamp: ts,
      });
    }
    this.sse.broadcast('calendar_synced', {
      auth,
      kconCalendarEvents: result.kconCalendarEvents,
      timestamp: ts,
    });
    this.sse.broadcast('state_updated', { reason: 'calendar_synced', timestamp: ts });

    return result;
  }

  listNotifications(): KconNotification[] {
    return this.db.getNotifications();
  }

  handleNotificationAction(
    notifId: string,
    rawBody: unknown,
  ): {
    notification: KconNotification;
    activity: KconActivity | null;
    group: DrlGroup | null;
    kconCalendarEvents: KconCalendarEvent[];
  } {
    const body = assertPlainObject(rawBody);
    const choice = body.choice;
    if (choice !== 'yes' && choice !== 'no') {
      throw new AppError(400, 'VALIDATION_ERROR', 'Giá trị "choice" phải là "yes" hoặc "no".');
    }

    const auth = this.db.getAuth();

    const result = this.db.inTransaction(() => {
      const notifications = this.db.getNotifications();
      const targetNotif = notifications.find((n) => n.id === notifId);
      if (!targetNotif) {
        throw new AppError(404, 'NOT_FOUND', `Không tìm thấy thông báo "${notifId}".`);
      }

      let drlGroups = this.db.getDrlGroups();
      const personalEvents = this.db.getPersonalEvents();
      let activities = this.db.getActivities();
      let resolvedText = targetNotif.resolved;
      let touchedActivityId: string | null = targetNotif.activityId;
      let touchedGroupId: string | null = null;

      if (targetNotif.type === 'new_open') {
        resolvedText = choice === 'yes' ? 'Đã chốt (+)' : 'Đã bỏ qua (−)';
        if (targetNotif.activityId) {
          activities = activities.map((a) =>
            a.id === targetNotif.activityId
              ? { ...a, userStatus: choice === 'yes' ? 'saved' : 'skipped' }
              : a,
          );
        }
      } else if (targetNotif.type === 'deadline') {
        resolvedText = choice === 'yes' ? 'Đã mở ĐK' : 'Để sau';
        if (choice === 'yes' && targetNotif.activityId) {
          activities = activities.map((a) =>
            a.id === targetNotif.activityId ? { ...a, registeredClicked: true } : a,
          );
        }
      } else if (targetNotif.type === 'schedule_change') {
        if (choice === 'yes') {
          resolvedText = 'Giữ vẫn tham gia ✓';
          if (targetNotif.activityId) {
            activities = activities.map((a) => {
              if (a.id !== targetNotif.activityId) return a;
              const nextStart = targetNotif.pendingStartAt || a.eventStartAt;
              const nextEnd = addMinutesIso(nextStart, a.durationMinutes);
              const nextLoc = targetNotif.pendingLocation || a.location;
              return {
                ...a,
                eventStartAt: nextStart,
                eventEndAt: nextEnd,
                location: nextLoc,
                userStatus: 'saved',
              };
            });
            activities = computeConflictsForActivities(activities, personalEvents);
          }
        } else {
          resolvedText = 'Bận rồi (−)';
          if (targetNotif.activityId) {
            activities = activities.map((a) =>
              a.id === targetNotif.activityId ? { ...a, userStatus: 'skipped' } : a,
            );
          }
        }
      } else if (targetNotif.type === 'drl_cap') {
        if (choice === 'yes') {
          resolvedText = 'Đã xem ĐRL';
        } else {
          resolvedText = 'Vẫn nhận gợi ý';
          if (targetNotif.groupId) {
            touchedGroupId = targetNotif.groupId;
            drlGroups = drlGroups.map((g) =>
              g.id === targetNotif.groupId ? { ...g, overrideSuggest: true } : g,
            );
            this.db.saveDrlGroups(drlGroups);
          }
        }
      }

      const existingCal = this.db.getCalendarEvents();
      const reconciled = reconcileKconCalendar(
        activities,
        drlGroups,
        existingCal,
        this.effectiveNowIso(auth),
        auth.mode,
      );
      this.db.replaceActivities(reconciled.activities);
      this.db.replaceCalendarEvents(reconciled.calendarEvents);

      const updatedNotif: KconNotification = {
        ...targetNotif,
        resolved: resolvedText,
      };
      const nextNotifs = notifications.map((n) => (n.id === notifId ? updatedNotif : n));
      this.db.replaceNotifications(nextNotifs);

      const updatedActivity = touchedActivityId
        ? reconciled.activities.find((a) => a.id === touchedActivityId) ?? null
        : null;
      const updatedGroup = touchedGroupId
        ? drlGroups.find((g) => g.id === touchedGroupId) ?? null
        : null;

      return {
        notification: updatedNotif,
        activity: updatedActivity,
        group: updatedGroup,
        drlGroups,
        kconCalendarEvents: reconciled.calendarEvents,
      };
    });

    const ts = new Date().toISOString();
    this.sse.broadcast('notification_resolved', {
      notification: result.notification,
      choice,
      timestamp: ts,
    });
    if (result.activity) {
      this.sse.broadcast('activity_updated', {
        activity: result.activity,
        action: result.activity.userStatus === 'saved' ? 'commit' : 'skip',
        timestamp: ts,
      });
    }
    if (result.group) {
      this.sse.broadcast('drl_updated', {
        group: result.group,
        drlGroups: result.drlGroups,
        totalDrlScore: getTotalDrlScore(result.drlGroups),
        timestamp: ts,
      });
    }
    this.sse.broadcast('calendar_synced', {
      auth,
      kconCalendarEvents: result.kconCalendarEvents,
      timestamp: ts,
    });
    this.sse.broadcast('state_updated', { reason: 'notification_action', timestamp: ts });

    return {
      notification: result.notification,
      activity: result.activity,
      group: result.group,
      kconCalendarEvents: result.kconCalendarEvents,
    };
  }
}
