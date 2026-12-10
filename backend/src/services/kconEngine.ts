import type {
  AuthMode,
  DrlGroup,
  KconActivity,
  KconCalendarEvent,
  PersonalEvent,
} from '../types/kcon.js';
import { addMinutesIso } from './timeUtils.js';

export function buildActivitySig(act: KconActivity): string {
  return `${act.eventStartAt}|${act.eventEndAt}|${act.location}|${act.title}`;
}

export function getDrlGroup(drlGroups: DrlGroup[], groupId: string): DrlGroup {
  return drlGroups.find((g) => g.id === groupId) ?? drlGroups[0];
}

export function getTotalDrlScore(drlGroups: DrlGroup[]): number {
  const sum = drlGroups.reduce((acc, g) => acc + Number(g.score || 0), 0);
  return Math.min(100, sum);
}

export function isActivityDrlAllowed(
  activity: KconActivity,
  drlGroups: DrlGroup[],
  includeCompletedDrl = false,
): boolean {
  const grp = getDrlGroup(drlGroups, activity.drlGroupId);
  if (!grp.done) return true;
  if (grp.overrideSuggest) return true;
  if (includeCompletedDrl) return true;
  return false;
}

export function isActivityEligibleForWidget(
  activity: KconActivity,
  drlGroups: DrlGroup[],
): boolean {
  if (activity.userStatus === 'skipped') return false;
  if (activity.hasConflict) return false;
  const grp = getDrlGroup(drlGroups, activity.drlGroupId);
  if (grp.done && !grp.overrideSuggest) return false;
  return true;
}

export function computeConflictsForActivities(
  activities: KconActivity[],
  personalEvents: PersonalEvent[],
): KconActivity[] {
  return activities.map((act) => {
    const aStart = new Date(act.eventStartAt).getTime();
    const aEnd = new Date(act.eventEndAt).getTime();
    let conflictHit: PersonalEvent | null = null;
    let overlapMinutes = 0;

    for (const pe of personalEvents) {
      const pStart = new Date(pe.startAt).getTime();
      const pEnd = new Date(pe.endAt).getTime();
      if (aStart < pEnd && pStart < aEnd) {
        const ov = Math.round((Math.min(aEnd, pEnd) - Math.max(aStart, pStart)) / 60_000);
        if (!conflictHit) {
          conflictHit = pe;
          overlapMinutes = ov;
        }
      }
    }

    if (conflictHit) {
      return {
        ...act,
        hasConflict: true,
        conflictSummary: `Trùng ${Math.max(1, overlapMinutes)}p: ${conflictHit.title}`,
      };
    }

    return {
      ...act,
      hasConflict: false,
      conflictSummary: 'Trống lịch học',
    };
  });
}

export function recomputeDrlGroups(drlGroups: DrlGroup[]): {
  groups: DrlGroup[];
  newlyCappedGroups: DrlGroup[];
} {
  const newlyCappedGroups: DrlGroup[] = [];
  const groups = drlGroups.map((grp) => {
    const prevDone = grp.done;
    const score = Math.max(0, Math.min(grp.max, Number(grp.score || 0)));
    const done = score >= grp.max;
    const pillMeta = done ? 'Đủ ✓' : `${score}/${grp.max}đ`;
    const next: DrlGroup = {
      ...grp,
      score,
      done,
      pillMeta,
    };
    if (!prevDone && done) {
      newlyCappedGroups.push(next);
    }
    return next;
  });

  return { groups, newlyCappedGroups };
}

export function reconcileKconCalendar(
  activities: KconActivity[],
  drlGroups: DrlGroup[],
  existingCalEvents: KconCalendarEvent[],
  referenceNowIso: string,
  source: AuthMode = 'ueh',
): {
  activities: KconActivity[];
  calendarEvents: KconCalendarEvent[];
} {
  const nowMs = new Date(referenceNowIso).getTime();
  const mapByKey = new Map<string, KconCalendarEvent>();
  for (const ce of existingCalEvents) {
    mapByKey.set(`${ce.activityId}::${ce.kind}`, ce);
  }

  const nextCalendarEvents: KconCalendarEvent[] = [];
  const updatedActivities = activities.map((act) => {
    const grp = getDrlGroup(drlGroups, act.drlGroupId);
    const drlAllowed = !grp.done || grp.overrideSuggest;
    const regClosed = new Date(act.regDeadlineAt).getTime() <= nowMs;

    if (act.userStatus === 'skipped') {
      return {
        ...act,
        gcalRegOpenEventId: null,
        gcalEventId: null,
      };
    }

    let nextRegOpenId = act.gcalRegOpenEventId;
    let nextEventId = act.gcalEventId;
    let nextLastSyncedSig = act.lastSyncedSig;

    if (act.userStatus === 'suggested' && !act.hasConflict && drlAllowed && !regClosed) {
      const existingOpen = mapByKey.get(`${act.id}::reg_open`);
      const openId = act.gcalRegOpenEventId || existingOpen?.id || `kcon-open-${act.id}`;
      nextRegOpenId = openId;
      nextCalendarEvents.push({
        id: openId,
        activityId: act.id,
        kind: 'reg_open',
        summary: `[Mở đơn KCON] ${act.title}`,
        startAt: act.regOpenAt,
        endAt: addMinutesIso(act.regOpenAt, 30),
        location: act.location,
        reminderText: 'Mở cổng đăng ký',
        source,
      });
    } else if (act.userStatus === 'suggested' && grp.done && !grp.overrideSuggest) {
      nextRegOpenId = null;
    }

    if (act.userStatus === 'saved') {
      const existingEv = mapByKey.get(`${act.id}::event`);
      const evId = act.gcalEventId || existingEv?.id || `kcon-ev-${act.id}`;
      nextEventId = evId;
      nextLastSyncedSig = buildActivitySig(act);
      nextCalendarEvents.push({
        id: evId,
        activityId: act.id,
        kind: 'event',
        summary: `[Sự kiện KCON] ${act.title}`,
        startAt: act.eventStartAt,
        endAt: act.eventEndAt,
        location: act.location,
        reminderText: 'Nhắc trước 1 ngày (1440 phút)',
        source,
      });
    } else {
      nextEventId = null;
    }

    return {
      ...act,
      gcalRegOpenEventId: nextRegOpenId,
      gcalEventId: nextEventId,
      lastSyncedSig: nextLastSyncedSig,
    };
  });

  return {
    activities: updatedActivities,
    calendarEvents: nextCalendarEvents,
  };
}
