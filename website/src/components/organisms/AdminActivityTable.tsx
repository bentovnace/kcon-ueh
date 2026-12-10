import React from 'react';
import type { DrlGroup, KconActivity, KconCalendarEvent } from '../../types/kcon';
import { formatDateShort, formatEventRange, formatTimeHM, GCAL_CALENDAR_NAME } from '../../utils/time';
import { Badge, Button, Icon, Pill } from '../atoms';
import { KpiStatCard } from '../molecules';

export interface AdminStatsPanelProps {
  activities: KconActivity[];
  drlGroups: DrlGroup[];
  kconCalendarEvents: KconCalendarEvent[];
}

export const AdminStatsPanel: React.FC<AdminStatsPanelProps> = ({
  activities,
  drlGroups,
  kconCalendarEvents,
}) => {
  const savedCount = activities.filter((a) => a.userStatus === 'saved').length;
  const suggestedCount = activities.filter((a) => a.userStatus === 'suggested').length;
  const skippedCount = activities.filter((a) => a.userStatus === 'skipped').length;
  const regClickCount = activities.filter((a) => a.registeredClicked).length;
  const conflictCount = activities.filter((a) => a.hasConflict).length;
  const freeCount = activities.length - conflictCount;
  const syncedCalCount = kconCalendarEvents.length;

  return (
    <div className="bento-card" id="adminStatsPanel">
      <div className="bento-card-head">
        <div>
          <h3>
            <Icon name="barChart" size={16} /> Thống kê tương tác trực tiếp
          </h3>
          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            Cập nhật tức thì khi BTC đăng/sửa hoặc Sinh viên bấm +, −, Đăng ký
          </span>
        </div>
      </div>

      <div className="admin-stats-grid">
        <KpiStatCard
          value={activities.length}
          label="Hoạt động KQM"
          sublabel={`${suggestedCount} gợi ý · ${skippedCount} bỏ qua`}
        />
        <KpiStatCard
          value={savedCount}
          valueColor="var(--drl-completed)"
          label="Đã chốt (+)"
          sublabel={`${regClickCount} lượt bấm Đăng ký`}
        />
        <KpiStatCard
          value={syncedCalCount}
          valueColor="var(--brand)"
          label={`Sự kiện "${GCAL_CALENDAR_NAME}"`}
          sublabel="Đồng bộ tự động qua KCON"
        />
        <KpiStatCard
          value={`${freeCount} / ${conflictCount}`}
          label="Trống lịch / Trùng lịch"
          sublabel="Đối chiếu Google Calendar"
        />
      </div>

      <div className="filter-scroll">
        {drlGroups.map((g) => {
          const count = activities.filter((a) => a.drlGroupId === g.id).length;
          return (
            <Pill key={g.id} asSpan>
              {g.shortName}: {count} HĐ
            </Pill>
          );
        })}
      </div>
    </div>
  );
};

export interface AdminActivityTableProps {
  activities: KconActivity[];
  drlGroups: DrlGroup[];
  editingActivityId: string | null;
  onEdit: (id: string) => void;
  onPushDeadline: (id: string) => void;
}

export const AdminActivityTable: React.FC<AdminActivityTableProps> = ({
  activities,
  drlGroups,
  editingActivityId,
  onEdit,
  onPushDeadline,
}) => (
  <div className="bento-card" id="adminActivityList">
    <div className="bento-card-head">
      <div>
        <h3>
          <Icon name="list" size={16} /> Danh sách Hoạt động KQM ({activities.length})
        </h3>
        <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
          Chỉnh sửa lịch để kích hoạt luồng Push 2 nút (&quot;Giữ vẫn tham gia&quot; / &quot;Bận rồi&quot;)
        </span>
      </div>
    </div>

    <div className="admin-act-list">
      {activities.map((act) => {
        const grp = drlGroups.find((g) => g.id === act.drlGroupId) || drlGroups[0];
        const statusLabel =
          act.userStatus === 'saved'
            ? 'Đã chốt (+)'
            : act.userStatus === 'skipped'
              ? 'Đã bỏ qua (−)'
              : 'Gợi ý';

        return (
          <div
            key={act.id}
            className={`admin-act-row${editingActivityId === act.id ? ' is-editing' : ''}`}
          >
            <div className="admin-act-row-head">
              <div style={{ minWidth: 0, flex: 1 }}>
                <b style={{ fontSize: '13.5px', display: 'block' }}>{act.title}</b>
                <small style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                  {act.organizer} · {grp?.name || 'ĐRL'} (+{act.drlPoints}đ)
                </small>
              </div>
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                <Badge variant={act.userStatus === 'saved' ? 'free' : 'brand'}>
                  {statusLabel}
                </Badge>
                <Badge variant={act.hasConflict ? 'conflict' : 'free'}>
                  <Icon name={act.hasConflict ? 'alert' : 'check'} size={11} />{' '}
                  {act.hasConflict ? 'Trùng lịch' : 'Trống lịch'}
                </Badge>
              </div>
            </div>

            <div
              style={{
                fontSize: '11.5px',
                color: 'var(--text-secondary)',
                display: 'flex',
                flexDirection: 'column',
                gap: 3,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                <Icon name="calendar" size={12} /> Diễn ra:{' '}
                <b style={{ color: 'var(--text-primary)' }}>
                  {formatEventRange(act.eventStartAt, act.eventEndAt)}
                </b>{' '}
                · <Icon name="mapPin" size={12} /> {act.location}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                <Icon name="clock" size={12} /> Mở đơn: {formatDateShort(act.regOpenAt)}{' '}
                {formatTimeHM(act.regOpenAt)} · Hạn ĐK: {formatDateShort(act.regDeadlineAt)}{' '}
                {formatTimeHM(act.regDeadlineAt)}
              </span>
            </div>

            <div className="admin-act-row-acts">
              <Button variant="soft" onClick={() => onEdit(act.id)}>
                <Icon name="edit" size={12} /> Sửa giờ / địa điểm
              </Button>
              <Button onClick={() => onPushDeadline(act.id)}>
                <Icon name="bell" size={12} /> Bắn Push Nhắc hạn
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  </div>
);
