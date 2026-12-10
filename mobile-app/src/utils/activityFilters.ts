import { DrlGroup, KconActivity, StatusTab } from '../types/kcon';
import { isActivityDrlAllowed } from './dateAndSchedule';

export interface ActivityFilterCriteria {
  drlGroupId: string;
  topic: string;
  statusTab: StatusTab;
  includeCompletedDrl: boolean;
  search: string;
  unitCode: string;
  greenCampusOnly: boolean;
  drsStatus: string;
}

function norm(value: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export function matchesSearch(act: KconActivity, query: string): boolean {
  const q = norm(query.trim());
  if (!q) return true;
  const haystack = [
    act.title,
    act.shortTitle,
    act.activityCode || '',
    act.organizer,
    act.topic,
    ...(act.drsCriteriaCodes || []),
    ...(act.greenCampusCodes || []),
  ]
    .map(norm)
    .join(' | ');
  return haystack.includes(q);
}

export function filterActivities(
  activities: KconActivity[],
  drlGroups: DrlGroup[],
  f: ActivityFilterCriteria,
  referenceNow: string,
): KconActivity[] {
  const nowMs = new Date(referenceNow).getTime();
  return activities
    .filter((act) => {
      if (act.userStatus !== f.statusTab) return false;
      if (f.drlGroupId !== 'all' && act.drlGroupId !== f.drlGroupId) return false;
      if (f.topic !== 'all' && act.topic !== f.topic) return false;
      if (f.unitCode !== 'all' && act.unitCode !== f.unitCode) return false;
      if (f.drsStatus !== 'all' && act.drsStatus !== f.drsStatus) return false;
      if (f.greenCampusOnly && !(act.greenCampusCodes && act.greenCampusCodes.length > 0))
        return false;
      if (!matchesSearch(act, f.search)) return false;
      if (f.statusTab === 'suggested' && !f.includeCompletedDrl) {
        if (!isActivityDrlAllowed(act, drlGroups, false)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const aExp = new Date(a.regDeadlineAt).getTime() <= nowMs ? 1 : 0;
      const bExp = new Date(b.regDeadlineAt).getTime() <= nowMs ? 1 : 0;
      if (aExp !== bExp) return aExp - bExp;
      return new Date(a.regDeadlineAt).getTime() - new Date(b.regDeadlineAt).getTime();
    });
}

export function listUnitCodes(activities: KconActivity[]): string[] {
  const set = new Set<string>();
  for (const a of activities) if (a.unitCode) set.add(a.unitCode);
  return Array.from(set);
}
