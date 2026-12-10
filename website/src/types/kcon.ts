export type KconTheme = 'kqm' | 'lavender' | 'ecovia' | 'dark';

export type AppTopTab = 'tab-login' | 'tab-web-student' | 'tab-web-admin';

export type ActivityUserStatus = 'suggested' | 'saved' | 'skipped';

export type NotificationType = 'new_open' | 'deadline' | 'schedule_change' | 'drl_cap';

export type SheetTab = 'detail' | 'week' | 'drl' | 'saved';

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
  source: 'ueh' | 'google';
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
  drsStatus?: string;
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
  kind: 'reg_open' | 'event';
  summary: string;
  startAt: string;
  endAt: string;
  location: string;
  reminderText: string;
  source: 'ueh' | 'google';
}

export interface AuthState {
  mode: 'ueh' | 'google';
  clientId?: string;
  connected: boolean;
  accessToken?: string | null;
  kconCalendarId: string | null;
  kconCalendarName: string;
  lastSyncAt: string | null;
  syncing: boolean;
  syncStatusText: string;
  lastError: string | null;
  isSignedIn: boolean;
  role: 'student' | 'btc';
  userName: string;
  userEmail: string;
  studentId: string;
  btcDepartment: string;
}

export interface FilterState {
  drlGroupId: string;
  topic: string;
  statusTab: ActivityUserStatus;
  includeCompletedDrl: boolean;
  weekOffset: number;
  selectedDayIdx: number;
  semester: string;
  drsStatus: string;
  unitCode: string;
  greenCampusOnly: boolean;
  search: string;
  viewMode: 'cards' | 'table';
}

export interface AdminFormDraft {
  title: string;
  shortTitle: string;
  organizer: string;
  topic: string;
  publishedAt: string;
  regOpenAt: string;
  regDeadlineAt: string;
  eventStartAt: string;
  durationMinutes: string;
  location: string;
  regUrl: string;
  description: string;
  benefits: string;
  drlGroupId: string;
  drlPoints: string;
  activityCode?: string;
  semester?: string;
  unitCode?: string;
  drsStatus?: string;
  drsCriteriaCodes?: string;
  greenCampusCodes?: string;
}

export interface AdminActivityPayload {
  title: string;
  shortTitle: string;
  organizer: string;
  topic: string;
  publishedAt: string;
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
  drsStatus?: string;
  drsCriteriaCodes?: string[];
  greenCampusCodes?: string[];
}

export interface UehProviderStatus {
  mode: 'google-workspace' | 'official-ueh';
  ready: boolean;
  supportedModes: string[];
  allowedDomains: string[];
  googleOidcConfigured: boolean;
  googleClientId?: string;
  officialApiConfigured: boolean;
  capabilities: {
    studentSso: boolean;
    icsTimetableImport: boolean;
    liveOfficialTimetableApi: boolean;
    liveOfficialDrlApi: boolean;
  };
  diagnostics: string;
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
