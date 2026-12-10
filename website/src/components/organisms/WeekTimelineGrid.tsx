import React, { useState } from 'react';
import type { DrlGroup, KconActivity, PersonalEvent } from '../../types/kcon';
import { formatTimeHM, getActiveWeekRange, getVnParts } from '../../utils/time';
import { Button, Icon } from '../atoms';
import { ScheduleSlotItem } from '../molecules';

const MAX_VISIBLE_KCON_PER_DAY = 3;

export interface WeekTimelineGridProps {
  mode: 'student' | 'admin';
  referenceNow: Date;
  weekOffset: number;
  personalEvents: PersonalEvent[];
  activities: KconActivity[];
  drlGroups: DrlGroup[];
  onShiftWeek: (delta: number) => void;
  onSelectActivity: (activityId: string) => void;
}

interface DayKconSlot {
  timeMs: number;
  timeText: string;
  kindLabel: string;
  title: string;
  status: string;
  hasConflict: boolean;
  activityId: string;
  organizer: string;
}

export const WeekTimelineGrid: React.FC<WeekTimelineGridProps> = ({
  mode,
  referenceNow,
  weekOffset,
  personalEvents,
  activities,
  drlGroups,
  onShiftWeek,
  onSelectActivity,
}) => {
  const [expandedDays, setExpandedDays] = useState<Record<number, boolean>>({});
  const weekRange = getActiveWeekRange(referenceNow, weekOffset);
  const nowParts = getVnParts(referenceNow);

  const toggleDayExpand = (dayIdx: number) => {
    setExpandedDays((prev) => ({ ...prev, [dayIdx]: !prev[dayIdx] }));
  };

  const days = weekRange.days.map((d) => {
    const personal = personalEvents
      .filter((pe) => {
        const ms = new Date(pe.startAt).getTime();
        return ms >= d.startMs && ms <= d.endMs;
      })
      .map((pe) => ({
        id: pe.id,
        timeMs: new Date(pe.startAt).getTime(),
        timeRange: `${formatTimeHM(pe.startAt)}–${formatTimeHM(pe.endAt)}`,
        title: pe.title,
      }))
      .sort((a, b) => a.timeMs - b.timeMs);

    const kcon: DayKconSlot[] = [];
    for (const act of activities) {
      if (act.userStatus === 'skipped') continue;
      const grp = drlGroups.find((g) => g.id === act.drlGroupId) || drlGroups[0];
      const drlEligible = !grp?.done || grp?.overrideSuggest;
      const showOpenMarker =
        mode === 'admin' ||
        act.userStatus === 'saved' ||
        (drlEligible && act.drsStatus !== 'Hoàn thành');

      const openMs = new Date(act.regOpenAt).getTime();
      if (showOpenMarker && openMs >= d.startMs && openMs <= d.endMs) {
        kcon.push({
          timeMs: openMs,
          timeText: formatTimeHM(act.regOpenAt),
          kindLabel: 'Mở đơn',
          title: act.shortTitle || `${act.title.slice(0, 24)} (${grp?.shortName || 'ĐRL'})`,
          status: act.userStatus,
          hasConflict: false,
          activityId: act.id,
          organizer: act.organizer,
        });
      }
      const evMs = new Date(act.eventStartAt).getTime();
      if (evMs >= d.startMs && evMs <= d.endMs) {
        kcon.push({
          timeMs: evMs,
          timeText: `${formatTimeHM(act.eventStartAt)}–${formatTimeHM(act.eventEndAt)}`,
          kindLabel: 'Diễn ra',
          title: act.shortTitle,
          status: act.userStatus,
          hasConflict: act.hasConflict,
          activityId: act.id,
          organizer: act.organizer,
        });
      }
    }
    kcon.sort((a, b) => a.timeMs - b.timeMs);

    return { ...d, personal, kcon };
  });

  return (
    <div className="bento-card">
      <div className="bento-card-head">
        <div>
          <h3>
            <Icon name="calendar" size={16} />
            {mode === 'admin' ? 'Lịch phát hành KQM trên trục ngày' : 'Lịch Tuần KCON'} (
            {weekRange.days[0].fullDate} – {weekRange.days[6].fullDate})
          </h3>
          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            {mode === 'admin'
              ? 'Theo dõi lịch Mở đơn & Diễn ra theo từng Ban trực thuộc KQM để tránh trùng sự kiện'
              : 'Hiển thị song song lịch học cá nhân & các mốc Mở đơn / Diễn ra của KQM'}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <Button onClick={() => onShiftWeek(-1)}>‹ Tuần trước</Button>
          <Button variant="soft" onClick={() => onShiftWeek(0)}>
            Tuần hiện tại
          </Button>
          <Button onClick={() => onShiftWeek(1)}>Tuần sau ›</Button>
        </div>
      </div>

      <div className="bento-week-grid">
        {days.map((d) => {
          const isToday = mode === 'student' && d.idx === nowParts.monIdx && weekOffset === 0;
          const isExpanded = Boolean(expandedDays[d.idx]);
          const visibleKcon = isExpanded
            ? d.kcon
            : d.kcon.slice(0, MAX_VISIBLE_KCON_PER_DAY);
          const hiddenCount = Math.max(0, d.kcon.length - visibleKcon.length);

          return (
            <div key={d.idx} className={`bento-day-col${isToday ? ' is-today' : ''}`}>
              <div className="bento-day-hdr">
                <span>
                  {d.label} · {d.fullDate}
                </span>
                {mode === 'student' && isToday && <span className="today-pill">Hôm nay</span>}
                {mode === 'admin' && (
                  <span style={{ fontSize: 10, color: 'var(--text-secondary)' }}>
                    {d.kcon.length} mốc
                  </span>
                )}
              </div>

              {mode === 'student' &&
                d.personal.map((p) => (
                  <ScheduleSlotItem
                    key={p.id}
                    variant="personal"
                    headerText={p.timeRange}
                    title={p.title}
                  />
                ))}

              {visibleKcon.map((k, idx) => {
                const variant =
                  mode === 'admin'
                    ? k.status === 'saved'
                      ? 'saved'
                      : 'kcon'
                    : k.hasConflict
                      ? 'conflict'
                      : k.status === 'saved'
                        ? 'saved'
                        : 'kcon';

                const footerText =
                  mode === 'admin'
                    ? k.organizer
                    : k.hasConflict
                      ? 'Trùng lịch'
                      : k.status === 'saved'
                        ? 'Đã chốt'
                        : 'Trống lịch';

                return (
                  <ScheduleSlotItem
                    key={`${k.activityId}-${k.kindLabel}-${idx}`}
                    variant={variant}
                    headerText={`[${k.kindLabel}] ${k.timeText}`}
                    title={k.title}
                    footerText={footerText}
                    footerMuted={mode === 'admin'}
                    onClick={() => onSelectActivity(k.activityId)}
                    tooltip={mode === 'admin' ? 'Bấm để chỉnh sửa hoạt động này' : undefined}
                  />
                );
              })}

              {d.kcon.length > MAX_VISIBLE_KCON_PER_DAY && (
                <button
                  type="button"
                  className="week-expand-btn"
                  onClick={() => toggleDayExpand(d.idx)}
                >
                  {isExpanded ? 'Thu gọn' : `+${hiddenCount} mốc khác`}
                </button>
              )}

              {mode === 'student' && !d.personal.length && !d.kcon.length && (
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', opacity: 0.65 }}>
                  Trống lịch
                </div>
              )}

              {mode === 'admin' && !d.kcon.length && (
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', opacity: 0.65 }}>
                  Chưa có lịch phát hành
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
