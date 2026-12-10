export type AuthMode = 'ueh' | 'google';
export type UserRole = 'student' | 'btc';
export type ActivityUserStatus = 'suggested' | 'saved' | 'skipped';
export type DrsActivityStatus =
  | 'Đang mở đăng ký'
  | 'Đã duyệt'
  | 'Đang tổ chức'
  | 'Đã tổ chức'
  | 'Hoàn thành'
  | 'Đã kết thúc';
export type NotificationType = 'new_open' | 'deadline' | 'schedule_change' | 'drl_cap';
export type CalendarEventKind = 'reg_open' | 'event';

export interface AuthState {
  mode: AuthMode;
  connected: boolean;
  kconCalendarId: string | null;
  kconCalendarName: string;
  lastSyncAt: string | null;
  syncing: boolean;
  syncStatusText: string;
  lastError: string | null;
  isSignedIn: boolean;
  role: UserRole;
  userName: string;
  userEmail: string;
  studentId: string;
  btcDepartment: string;
}

export interface DrlGroup {
  id: string;
  name: string;
  shortName: string;
  score: number;
  max: number;
  done: boolean;
  overrideSuggest: boolean;
  color: string;
  pillMeta: string;
}

export interface PersonalEvent {
  id: string;
  title: string;
  startAt: string;
  endAt: string;
  source: AuthMode;
}

export interface KconActivity {
  id: string;
  title: string;
  shortTitle: string;
  organizer: string;
  topic: string;
  publishedAt: string;
  regOpenAt: string;
  regDeadlineAt: string;
  eventStartAt: string;
  durationMinutes: number;
  eventEndAt: string;
  location: string;
  regUrl: string;
  description: string;
  benefits: string;
  drlGroupId: string;
  drlPoints: number;
  userStatus: ActivityUserStatus;
  registeredClicked: boolean;
  hasConflict: boolean;
  conflictSummary: string;
  gcalRegOpenEventId: string | null;
  gcalEventId: string | null;
  lastSyncedSig: string | null;
  lastSyncedRegOpenSig: string | null;
  previousScheduleText: string | null;
  activityCode?: string;
  semester?: string;
  unitCode?: string;
  drsStatus?: DrsActivityStatus | string;
  drsCriteriaCodes?: string[];
  greenCampusCodes?: string[];
}

export interface KconNotification {
  id: string;
  type: NotificationType;
  tabLabel: string;
  activityId: string | null;
  groupId: string | null;
  pendingStartAt: string | null;
  pendingLocation: string | null;
  dino: string;
  meta: string;
  title: string;
  desc: string;
  yesLabel: string;
  noLabel: string;
  timeLabel: string;
  resolved: string | null;
  createdAt: string;
}

export interface KconCalendarEvent {
  id: string;
  activityId: string;
  kind: CalendarEventKind;
  summary: string;
  startAt: string;
  endAt: string;
  location: string;
  reminderText: string;
  source: AuthMode;
}

export interface KconStateSnapshot {
  auth: AuthState;
  drlGroups: DrlGroup[];
  personalEvents: PersonalEvent[];
  activities: KconActivity[];
  notifications: KconNotification[];
  kconCalendarEvents: KconCalendarEvent[];
  totalDrlScore: number;
  baseCompletedCount: number;
  referenceNow: string;
}

export interface CreateActivityInput {
  title: string;
  shortTitle?: string;
  organizer: string;
  topic: string;
  publishedAt?: string;
  regOpenAt: string;
  regDeadlineAt: string;
  eventStartAt: string;
  durationMinutes: number;
  location: string;
  regUrl: string;
  description: string;
  benefits: string;
  drlGroupId: string;
  drlPoints: number;
  activityCode?: string;
  semester?: string;
  unitCode?: string;
  drsStatus?: DrsActivityStatus | string;
  drsCriteriaCodes?: string[];
  greenCampusCodes?: string[];
}

export interface UpdateActivityInput {
  title?: string;
  shortTitle?: string;
  organizer?: string;
  topic?: string;
  publishedAt?: string;
  regOpenAt?: string;
  regDeadlineAt?: string;
  eventStartAt?: string;
  durationMinutes?: number;
  location?: string;
  regUrl?: string;
  description?: string;
  benefits?: string;
  drlGroupId?: string;
  drlPoints?: number;
  activityCode?: string;
  semester?: string;
  unitCode?: string;
  drsStatus?: DrsActivityStatus | string;
  drsCriteriaCodes?: string[];
  greenCampusCodes?: string[];
}

export type SseEventName =
  | 'connected'
  | 'activity_created'
  | 'activity_updated'
  | 'activity_deleted'
  | 'notification'
  | 'notification_resolved'
  | 'drl_updated'
  | 'calendar_synced'
  | 'auth_updated'
  | 'state_updated';
