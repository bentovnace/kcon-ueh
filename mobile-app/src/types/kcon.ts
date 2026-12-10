export type ThemeId = 'kqm' | 'lavender' | 'ecovia' | 'dark';

export type MascotId =
  | 'auto'
  | 'orange'
  | 'lavender'
  | 'teal'
  | 'yellow'
  | 'urgent'
  | 'celebrate'
  | 'flex'
  | 'fomo';

export type ActivityUserStatus = 'suggested' | 'saved' | 'skipped';

export type NotificationType = 'new_open' | 'deadline' | 'schedule_change' | 'drl_cap';

export type SheetTab = 'detail' | 'week' | 'drl' | 'saved';

export type StatusTab = 'suggested' | 'saved' | 'skipped';

export interface AuthState {
  mode: 'ueh' | 'google';
  connected: boolean;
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

export interface DrlGroup {
  id: string; // 'academic' | 'volunteer' | 'skills' | 'union' | 'discipline'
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
  createdAt?: string;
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

export interface WeekDayRange {
  idx: number;
  label: string;
  dateNum: string;
  monthNum: string;
  fullDate: string;
  startMs: number;
  endMs: number;
}

export interface CombinedWeekDay extends WeekDayRange {
  personal: {
    id: string;
    timeMs: number;
    timeRange: string;
    title: string;
    source: 'ueh' | 'google';
  }[];
  kcon: {
    timeMs: number;
    timeText: string;
    kind: 'open' | 'event';
    kindLabel: string;
    title: string;
    sub: string;
    status: ActivityUserStatus;
    hasConflict: boolean;
    conflictSummary?: string;
    activityId: string;
  }[];
}

export type UehProviderMode = 'google-workspace' | 'official-ueh';

export interface UehProviderStatus {
  mode: UehProviderMode;
  ready: boolean;
  supportedModes: UehProviderMode[];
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

export interface IcsImportResult {
  importedCount: number;
  personalEvents: PersonalEvent[];
  activities: KconActivity[];
  kconCalendarEvents: KconCalendarEvent[];
}
