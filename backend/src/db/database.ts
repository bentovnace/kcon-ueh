import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  AuthMode,
  AuthState,
  CalendarEventKind,
  DrlGroup,
  KconActivity,
  KconCalendarEvent,
  KconNotification,
  NotificationType,
  PersonalEvent,
  UserRole,
} from '../types/kcon.js';
import {
  BASE_COMPLETED_COUNT,
  CORE_ACTIVITY_DRS_METADATA,
  createSeedActivities,
  createSeedAuth,
  createSeedDrsActivities,
  createSeedDrlGroups,
  createSeedNotifications,
  createSeedPersonalEvents,
  DEFAULT_REFERENCE_NOW,
} from './seed.js';
import {
  computeConflictsForActivities,
  reconcileKconCalendar,
} from '../services/kconEngine.js';

interface AuthRow {
  id: number;
  mode: string;
  connected: number;
  kcon_calendar_id: string | null;
  kcon_calendar_name: string;
  last_sync_at: string | null;
  syncing: number;
  sync_status_text: string;
  last_error: string | null;
  is_signed_in: number;
  role: string;
  user_name: string;
  user_email: string;
  student_id: string;
  btc_department: string;
}

interface DrlGroupRow {
  id: string;
  name: string;
  short_name: string;
  score: number;
  max_score: number;
  done: number;
  override_suggest: number;
  color: string;
  pill_meta: string;
  sort_order: number;
}

interface PersonalEventRow {
  id: string;
  title: string;
  start_at: string;
  end_at: string;
  source: string;
  sort_order: number;
}

interface ActivityRow {
  id: string;
  title: string;
  short_title: string;
  organizer: string;
  topic: string;
  published_at: string;
  reg_open_at: string;
  reg_deadline_at: string;
  event_start_at: string;
  duration_minutes: number;
  event_end_at: string;
  location: string;
  reg_url: string;
  description: string;
  benefits: string;
  drl_group_id: string;
  drl_points: number;
  user_status: string;
  registered_clicked: number;
  has_conflict: number;
  conflict_summary: string;
  gcal_reg_open_event_id: string | null;
  gcal_event_id: string | null;
  last_synced_sig: string | null;
  last_synced_reg_open_sig: string | null;
  previous_schedule_text: string | null;
  activity_code: string | null;
  semester: string | null;
  unit_code: string | null;
  drs_status: string | null;
  drs_criteria_codes: string | null;
  green_campus_codes: string | null;
  sort_order: number;
}

function parseJsonStringArray(raw: string | null): string[] | undefined {
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return undefined;
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return undefined;
  }
}

interface NotificationRow {
  id: string;
  type: string;
  tab_label: string;
  activity_id: string | null;
  group_id: string | null;
  pending_start_at: string | null;
  pending_location: string | null;
  dino: string;
  meta: string;
  title: string;
  descr: string;
  yes_label: string;
  no_label: string;
  time_label: string;
  resolved: string | null;
  created_at: string;
  sort_order: number;
}

interface CalendarEventRow {
  id: string;
  activity_id: string;
  kind: string;
  summary: string;
  start_at: string;
  end_at: string;
  location: string;
  reminder_text: string;
  source: string;
}

export class KconDatabase {
  readonly db: DatabaseSync;
  readonly referenceNow: string;

  constructor(dbPath = ':memory:', referenceNow = DEFAULT_REFERENCE_NOW) {
    if (dbPath !== ':memory:') {
      const dir = path.dirname(dbPath);
      fs.mkdirSync(dir, { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    this.referenceNow = referenceNow;
    this.initSchema(dbPath !== ':memory:');
    this.ensureActivityDrsColumns();
    this.seedIfEmpty();
    this.seedDrsActivitiesIfNeeded();
  }

  private initSchema(isFileBacked: boolean): void {
    if (isFileBacked) {
      this.db.exec('PRAGMA journal_mode = WAL;');
    }
    this.db.exec('PRAGMA foreign_keys = ON;');

    this.db.exec(`
      CREATE TABLE IF NOT EXISTS app_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS auth_state (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        mode TEXT NOT NULL,
        connected INTEGER NOT NULL,
        kcon_calendar_id TEXT,
        kcon_calendar_name TEXT NOT NULL,
        last_sync_at TEXT,
        syncing INTEGER NOT NULL,
        sync_status_text TEXT NOT NULL,
        last_error TEXT,
        is_signed_in INTEGER NOT NULL,
        role TEXT NOT NULL,
        user_name TEXT NOT NULL,
        user_email TEXT NOT NULL,
        student_id TEXT NOT NULL,
        btc_department TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS drl_groups (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        short_name TEXT NOT NULL,
        score INTEGER NOT NULL,
        max_score INTEGER NOT NULL,
        done INTEGER NOT NULL,
        override_suggest INTEGER NOT NULL,
        color TEXT NOT NULL,
        pill_meta TEXT NOT NULL,
        sort_order INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS personal_events (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        start_at TEXT NOT NULL,
        end_at TEXT NOT NULL,
        source TEXT NOT NULL,
        sort_order INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS activities (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        short_title TEXT NOT NULL,
        organizer TEXT NOT NULL,
        topic TEXT NOT NULL,
        published_at TEXT NOT NULL,
        reg_open_at TEXT NOT NULL,
        reg_deadline_at TEXT NOT NULL,
        event_start_at TEXT NOT NULL,
        duration_minutes INTEGER NOT NULL,
        event_end_at TEXT NOT NULL,
        location TEXT NOT NULL,
        reg_url TEXT NOT NULL,
        description TEXT NOT NULL,
        benefits TEXT NOT NULL,
        drl_group_id TEXT NOT NULL,
        drl_points INTEGER NOT NULL,
        user_status TEXT NOT NULL,
        registered_clicked INTEGER NOT NULL,
        has_conflict INTEGER NOT NULL,
        conflict_summary TEXT NOT NULL,
        gcal_reg_open_event_id TEXT,
        gcal_event_id TEXT,
        last_synced_sig TEXT,
        last_synced_reg_open_sig TEXT,
        previous_schedule_text TEXT,
        activity_code TEXT,
        semester TEXT,
        unit_code TEXT,
        drs_status TEXT,
        drs_criteria_codes TEXT,
        green_campus_codes TEXT,
        sort_order INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        tab_label TEXT NOT NULL,
        activity_id TEXT,
        group_id TEXT,
        pending_start_at TEXT,
        pending_location TEXT,
        dino TEXT NOT NULL,
        meta TEXT NOT NULL,
        title TEXT NOT NULL,
        descr TEXT NOT NULL,
        yes_label TEXT NOT NULL,
        no_label TEXT NOT NULL,
        time_label TEXT NOT NULL,
        resolved TEXT,
        created_at TEXT NOT NULL,
        sort_order INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS kcon_calendar_events (
        id TEXT PRIMARY KEY,
        activity_id TEXT NOT NULL,
        kind TEXT NOT NULL,
        summary TEXT NOT NULL,
        start_at TEXT NOT NULL,
        end_at TEXT NOT NULL,
        location TEXT NOT NULL,
        reminder_text TEXT NOT NULL,
        source TEXT NOT NULL
      );
    `);
  }

  private ensureActivityDrsColumns(): void {
    const cols = this.db
      .prepare('PRAGMA table_info(activities)')
      .all() as unknown as Array<{ name: string }>;
    const existing = new Set(cols.map((c) => c.name));

    const migrations: Array<[string, string]> = [
      ['activity_code', 'TEXT'],
      ['semester', 'TEXT'],
      ['unit_code', 'TEXT'],
      ['drs_status', 'TEXT'],
      ['drs_criteria_codes', 'TEXT'],
      ['green_campus_codes', 'TEXT'],
    ];

    for (const [colName, colType] of migrations) {
      if (!existing.has(colName)) {
        this.db.exec(`ALTER TABLE activities ADD COLUMN ${colName} ${colType};`);
      }
    }
  }

  private seedIfEmpty(): void {
    const existing = this.db.prepare('SELECT COUNT(*) AS cnt FROM drl_groups').get() as {
      cnt: number;
    };
    if (existing.cnt > 0) return;

    this.inTransaction(() => {
      this.db
        .prepare('INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)')
        .run('baseCompletedCount', String(BASE_COMPLETED_COUNT));

      this.saveAuth(createSeedAuth());

      const drlGroups = createSeedDrlGroups();
      this.saveDrlGroups(drlGroups);

      this.replacePersonalEvents(createSeedPersonalEvents());

      const seedActs = createSeedActivities();
      const reconciled = reconcileKconCalendar(
        seedActs,
        drlGroups,
        [],
        this.referenceNow,
        'ueh',
      );
      this.replaceActivities(reconciled.activities);
      this.replaceCalendarEvents(reconciled.calendarEvents);

      this.replaceNotifications(createSeedNotifications());

      this.db
        .prepare('INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)')
        .run('drsCatalogSeeded', '1');
    });
  }

  private seedDrsActivitiesIfNeeded(): void {
    const row = this.db
      .prepare('SELECT value FROM app_meta WHERE key = ?')
      .get('drsCatalogSeeded') as { value: string } | undefined;
    if (row?.value === '1') return;

    this.inTransaction(() => {
      const currentActs = this.getActivities();
      const existingIds = new Set(currentActs.map((a) => a.id));

      const enrichedCore = currentActs.map((act) => {
        const meta = CORE_ACTIVITY_DRS_METADATA[act.id];
        if (!meta) return act;
        return {
          ...act,
          activityCode: act.activityCode ?? meta.activityCode,
          semester: act.semester ?? meta.semester,
          unitCode: act.unitCode ?? meta.unitCode,
          drsStatus: act.drsStatus ?? meta.drsStatus,
          drsCriteriaCodes: act.drsCriteriaCodes ?? meta.drsCriteriaCodes,
          greenCampusCodes: act.greenCampusCodes ?? meta.greenCampusCodes,
        };
      });

      const drsAdditions = createSeedDrsActivities().filter(
        (item) => !existingIds.has(item.id),
      );

      const auth = this.getAuth();
      const drlGroups = this.getDrlGroups();
      const personalEvents = this.getPersonalEvents();
      const existingCal = this.getCalendarEvents();
      const withConflicts = computeConflictsForActivities(
        [...enrichedCore, ...drsAdditions],
        personalEvents,
      );
      const reconciled = reconcileKconCalendar(
        withConflicts,
        drlGroups,
        existingCal,
        this.referenceNow,
        auth.mode,
      );

      this.replaceActivities(reconciled.activities);
      this.replaceCalendarEvents(reconciled.calendarEvents);
      this.db
        .prepare('INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)')
        .run('drsCatalogSeeded', '1');
    });
  }

  inTransaction<T>(fn: () => T): T {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      this.db.exec('COMMIT');
      return result;
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  getBaseCompletedCount(): number {
    const row = this.db
      .prepare('SELECT value FROM app_meta WHERE key = ?')
      .get('baseCompletedCount') as { value: string } | undefined;
    return row ? Number(row.value) : BASE_COMPLETED_COUNT;
  }

  getAuth(): AuthState {
    const row = this.db
      .prepare('SELECT * FROM auth_state WHERE id = 1')
      .get() as AuthRow | undefined;
    if (!row) return createSeedAuth();
    return {
      mode: (row.mode === 'google' ? 'google' : 'ueh') as AuthMode,
      connected: Boolean(row.connected),
      kconCalendarId: row.kcon_calendar_id,
      kconCalendarName: row.kcon_calendar_name,
      lastSyncAt: row.last_sync_at,
      syncing: Boolean(row.syncing),
      syncStatusText: row.sync_status_text,
      lastError: row.last_error,
      isSignedIn: Boolean(row.is_signed_in),
      role: (row.role === 'btc' ? 'btc' : 'student') as UserRole,
      userName: row.user_name,
      userEmail: row.user_email,
      studentId: row.student_id,
      btcDepartment: row.btc_department,
    };
  }

  saveAuth(auth: AuthState): void {
    this.db
      .prepare(
        `INSERT OR REPLACE INTO auth_state (
          id, mode, connected, kcon_calendar_id, kcon_calendar_name,
          last_sync_at, syncing, sync_status_text, last_error,
          is_signed_in, role, user_name, user_email, student_id, btc_department
        ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        auth.mode,
        auth.connected ? 1 : 0,
        auth.kconCalendarId,
        auth.kconCalendarName,
        auth.lastSyncAt,
        auth.syncing ? 1 : 0,
        auth.syncStatusText,
        auth.lastError,
        auth.isSignedIn ? 1 : 0,
        auth.role,
        auth.userName,
        auth.userEmail,
        auth.studentId,
        auth.btcDepartment,
      );
  }

  getDrlGroups(): DrlGroup[] {
    const rows = this.db
      .prepare('SELECT * FROM drl_groups ORDER BY sort_order ASC')
      .all() as unknown as DrlGroupRow[];
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      shortName: r.short_name,
      score: r.score,
      max: r.max_score,
      done: Boolean(r.done),
      overrideSuggest: Boolean(r.override_suggest),
      color: r.color,
      pillMeta: r.pill_meta,
    }));
  }

  saveDrlGroups(groups: DrlGroup[]): void {
    const stmt = this.db.prepare(
      `INSERT OR REPLACE INTO drl_groups (
        id, name, short_name, score, max_score, done,
        override_suggest, color, pill_meta, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    groups.forEach((g, idx) => {
      stmt.run(
        g.id,
        g.name,
        g.shortName,
        g.score,
        g.max,
        g.done ? 1 : 0,
        g.overrideSuggest ? 1 : 0,
        g.color,
        g.pillMeta,
        idx,
      );
    });
  }

  getPersonalEvents(): PersonalEvent[] {
    const rows = this.db
      .prepare('SELECT * FROM personal_events ORDER BY sort_order ASC')
      .all() as unknown as PersonalEventRow[];
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      startAt: r.start_at,
      endAt: r.end_at,
      source: (r.source === 'google' ? 'google' : 'ueh') as AuthMode,
    }));
  }

  replacePersonalEvents(events: PersonalEvent[]): void {
    this.db.exec('DELETE FROM personal_events');
    const stmt = this.db.prepare(
      `INSERT INTO personal_events (id, title, start_at, end_at, source, sort_order)
       VALUES (?, ?, ?, ?, ?, ?)`,
    );
    events.forEach((ev, idx) => {
      stmt.run(ev.id, ev.title, ev.startAt, ev.endAt, ev.source, idx);
    });
  }

  getActivities(): KconActivity[] {
    const rows = this.db
      .prepare('SELECT * FROM activities ORDER BY sort_order ASC')
      .all() as unknown as ActivityRow[];
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      shortTitle: r.short_title,
      organizer: r.organizer,
      topic: r.topic,
      publishedAt: r.published_at,
      regOpenAt: r.reg_open_at,
      regDeadlineAt: r.reg_deadline_at,
      eventStartAt: r.event_start_at,
      durationMinutes: r.duration_minutes,
      eventEndAt: r.event_end_at,
      location: r.location,
      regUrl: r.reg_url,
      description: r.description,
      benefits: r.benefits,
      drlGroupId: r.drl_group_id,
      drlPoints: r.drl_points,
      userStatus: r.user_status as KconActivity['userStatus'],
      registeredClicked: Boolean(r.registered_clicked),
      hasConflict: Boolean(r.has_conflict),
      conflictSummary: r.conflict_summary,
      gcalRegOpenEventId: r.gcal_reg_open_event_id,
      gcalEventId: r.gcal_event_id,
      lastSyncedSig: r.last_synced_sig,
      lastSyncedRegOpenSig: r.last_synced_reg_open_sig,
      previousScheduleText: r.previous_schedule_text,
      ...(r.activity_code ? { activityCode: r.activity_code } : {}),
      ...(r.semester ? { semester: r.semester } : {}),
      ...(r.unit_code ? { unitCode: r.unit_code } : {}),
      ...(r.drs_status ? { drsStatus: r.drs_status } : {}),
      ...(parseJsonStringArray(r.drs_criteria_codes)
        ? { drsCriteriaCodes: parseJsonStringArray(r.drs_criteria_codes) }
        : {}),
      ...(parseJsonStringArray(r.green_campus_codes)
        ? { greenCampusCodes: parseJsonStringArray(r.green_campus_codes) }
        : {}),
    }));
  }

  getActivityById(id: string): KconActivity | null {
    return this.getActivities().find((a) => a.id === id) ?? null;
  }

  replaceActivities(activities: KconActivity[]): void {
    this.db.exec('DELETE FROM activities');
    const stmt = this.db.prepare(
      `INSERT INTO activities (
        id, title, short_title, organizer, topic, published_at,
        reg_open_at, reg_deadline_at, event_start_at, duration_minutes,
        event_end_at, location, reg_url, description, benefits,
        drl_group_id, drl_points, user_status, registered_clicked,
        has_conflict, conflict_summary, gcal_reg_open_event_id,
        gcal_event_id, last_synced_sig, last_synced_reg_open_sig,
        previous_schedule_text, activity_code, semester, unit_code,
        drs_status, drs_criteria_codes, green_campus_codes, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    activities.forEach((a, idx) => {
      stmt.run(
        a.id,
        a.title,
        a.shortTitle,
        a.organizer,
        a.topic,
        a.publishedAt,
        a.regOpenAt,
        a.regDeadlineAt,
        a.eventStartAt,
        a.durationMinutes,
        a.eventEndAt,
        a.location,
        a.regUrl,
        a.description,
        a.benefits,
        a.drlGroupId,
        a.drlPoints,
        a.userStatus,
        a.registeredClicked ? 1 : 0,
        a.hasConflict ? 1 : 0,
        a.conflictSummary,
        a.gcalRegOpenEventId,
        a.gcalEventId,
        a.lastSyncedSig,
        a.lastSyncedRegOpenSig,
        a.previousScheduleText,
        a.activityCode ?? null,
        a.semester ?? null,
        a.unitCode ?? null,
        a.drsStatus ?? null,
        a.drsCriteriaCodes ? JSON.stringify(a.drsCriteriaCodes) : null,
        a.greenCampusCodes ? JSON.stringify(a.greenCampusCodes) : null,
        idx,
      );
    });
  }

  getNotifications(): KconNotification[] {
    const rows = this.db
      .prepare('SELECT * FROM notifications ORDER BY sort_order ASC')
      .all() as unknown as NotificationRow[];
    return rows.map((r) => ({
      id: r.id,
      type: r.type as NotificationType,
      tabLabel: r.tab_label,
      activityId: r.activity_id,
      groupId: r.group_id,
      pendingStartAt: r.pending_start_at,
      pendingLocation: r.pending_location,
      dino: r.dino,
      meta: r.meta,
      title: r.title,
      desc: r.descr,
      yesLabel: r.yes_label,
      noLabel: r.no_label,
      timeLabel: r.time_label,
      resolved: r.resolved,
      createdAt: r.created_at,
    }));
  }

  replaceNotifications(notifications: KconNotification[]): void {
    const capped = notifications.slice(0, 8);
    this.db.exec('DELETE FROM notifications');
    const stmt = this.db.prepare(
      `INSERT INTO notifications (
        id, type, tab_label, activity_id, group_id,
        pending_start_at, pending_location, dino, meta,
        title, descr, yes_label, no_label, time_label,
        resolved, created_at, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    capped.forEach((n, idx) => {
      stmt.run(
        n.id,
        n.type,
        n.tabLabel,
        n.activityId,
        n.groupId,
        n.pendingStartAt,
        n.pendingLocation,
        n.dino,
        n.meta,
        n.title,
        n.desc,
        n.yesLabel,
        n.noLabel,
        n.timeLabel,
        n.resolved,
        n.createdAt,
        idx,
      );
    });
  }

  prependNotification(notif: KconNotification): KconNotification[] {
    const current = this.getNotifications();
    const next = [notif, ...current].slice(0, 8);
    this.replaceNotifications(next);
    return next;
  }

  getCalendarEvents(): KconCalendarEvent[] {
    const rows = this.db
      .prepare('SELECT * FROM kcon_calendar_events ORDER BY start_at ASC, id ASC')
      .all() as unknown as CalendarEventRow[];
    return rows.map((r) => ({
      id: r.id,
      activityId: r.activity_id,
      kind: r.kind as CalendarEventKind,
      summary: r.summary,
      startAt: r.start_at,
      endAt: r.end_at,
      location: r.location,
      reminderText: r.reminder_text,
      source: (r.source === 'google' ? 'google' : 'ueh') as AuthMode,
    }));
  }

  replaceCalendarEvents(events: KconCalendarEvent[]): void {
    this.db.exec('DELETE FROM kcon_calendar_events');
    const stmt = this.db.prepare(
      `INSERT INTO kcon_calendar_events (
        id, activity_id, kind, summary, start_at, end_at,
        location, reminder_text, source
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const ev of events) {
      stmt.run(
        ev.id,
        ev.activityId,
        ev.kind,
        ev.summary,
        ev.startAt,
        ev.endAt,
        ev.location,
        ev.reminderText,
        ev.source,
      );
    }
  }

  close(): void {
    this.db.close();
  }
}
