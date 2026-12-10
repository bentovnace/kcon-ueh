import React from 'react';
import type { ActivityUserStatus, DrlGroup, FilterState, KconActivity } from '../../types/kcon';
import {
  formatCountdown,
  formatEventRange,
  formatPublishedAgo,
  formatTimeHM,
} from '../../utils/time';
import { stripLeadingEmoji } from '../../utils/validation';
import { Badge, Button, Icon, Input, Pill, Select } from '../atoms';
import { ActivityActionBar } from '../molecules';

export interface ActivityFeedSectionProps {
  activities: KconActivity[];
  filteredActivities: KconActivity[];
  drlGroups: DrlGroup[];
  filters: FilterState;
  topics: string[];
  semesters: string[];
  units: string[];
  drsStatuses: string[];
  statusCounts: Record<ActivityUserStatus, number>;
  referenceNow: Date;
  onChangeTopic: (topic: string) => void;
  onChangeDrlGroup: (groupId: string) => void;
  onChangeStatusTab: (status: ActivityUserStatus) => void;
  onChangeSearch: (search: string) => void;
  onChangeSemester: (semester: string) => void;
  onChangeUnit: (unitCode: string) => void;
  onChangeDrsStatus: (drsStatus: string) => void;
  onToggleGreenCampus: () => void;
  onChangeViewMode: (mode: 'cards' | 'table') => void;
  onResetFilters: () => void;
  onOpenQuickView: (activityId: string) => void;
  onCommit: (id: string) => void;
  onSkip: (id: string) => void;
  onRestore: (id: string) => void;
  onRegister: (id: string) => void;
}

export const ActivityFeedSection: React.FC<ActivityFeedSectionProps> = ({
  filteredActivities,
  drlGroups,
  filters,
  topics,
  semesters,
  units,
  drsStatuses,
  statusCounts,
  referenceNow,
  onChangeTopic,
  onChangeDrlGroup,
  onChangeStatusTab,
  onChangeSearch,
  onChangeSemester,
  onChangeUnit,
  onChangeDrsStatus,
  onToggleGreenCampus,
  onChangeViewMode,
  onResetFilters,
  onOpenQuickView,
  onCommit,
  onSkip,
  onRestore,
  onRegister,
}) => (
  <div
    className={`bento-card${filters.viewMode === 'table' ? ' is-table-view' : ''}`}
    id="webStudentOpportunities"
  >
    <div className="bento-card-head">
      <h3>
        <Icon name="flame" size={16} /> Sắp đóng đơn &amp; Cơ hội KQM
      </h3>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <div className="drs-view-switch" role="tablist" aria-label="Chế độ hiển thị">
          <button
            type="button"
            className={`drs-view-btn${filters.viewMode === 'cards' ? ' active' : ''}`}
            onClick={() => onChangeViewMode('cards')}
          >
            Thẻ cơ hội
          </button>
          <button
            type="button"
            className={`drs-view-btn${filters.viewMode === 'table' ? ' active' : ''}`}
            onClick={() => onChangeViewMode('table')}
          >
            Bảng DRS
          </button>
        </div>

        <Select
          id="webTopicFilter"
          value={filters.topic}
          onChange={(e) => onChangeTopic(e.target.value || 'all')}
          style={{ width: 'auto', maxWidth: 185 }}
          aria-label="Lọc theo chủ đề"
        >
          <option value="all">Chủ đề: Tất cả</option>
          {topics.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </Select>
      </div>
    </div>

    {/* UEH DRS Filter Toolbar */}
    <div className="drs-toolbar">
      <div className="drs-toolbar-row">
        <Input
          type="text"
          className="drs-search-input"
          value={filters.search}
          onChange={(e) => onChangeSearch(e.target.value)}
          placeholder="Tìm theo tên hoặc mã hoạt động UEH..."
          aria-label="Tìm theo tên hoặc mã hoạt động UEH"
        />
        <button
          type="button"
          className={`drs-green-toggle${filters.greenCampusOnly ? ' active' : ''}`}
          onClick={onToggleGreenCampus}
        >
          <Icon name="sparkles" size={12} /> Green Campus
        </button>
        <Button onClick={onResetFilters} style={{ padding: '5.5px 10px', fontSize: 11 }}>
          Đặt lại
        </Button>
      </div>

      <div className="drs-toolbar-row">
        <Select
          className="drs-select-compact"
          value={filters.semester}
          onChange={(e) => onChangeSemester(e.target.value)}
          aria-label="Học kỳ"
        >
          {semesters.map((s) => (
            <option key={s} value={s}>
              HK: {s}
            </option>
          ))}
          <option value="all">Tất cả học kỳ</option>
        </Select>

        <Select
          className="drs-select-compact"
          value={filters.unitCode}
          onChange={(e) => onChangeUnit(e.target.value)}
          aria-label="Đơn vị"
        >
          <option value="all">Đơn vị: Tất cả</option>
          {units.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </Select>

        <Select
          className="drs-select-compact"
          value={filters.drsStatus}
          onChange={(e) => onChangeDrsStatus(e.target.value)}
          aria-label="Trạng thái DRS"
        >
          <option value="all">Trạng thái DRS: Tất cả</option>
          {drsStatuses.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </Select>
      </div>
    </div>

    <div className="filter-scroll" style={{ marginBottom: 9 }}>
      <Pill active={filters.drlGroupId === 'all'} onClick={() => onChangeDrlGroup('all')}>
        Tất cả ĐRL
      </Pill>
      {drlGroups.map((g) => (
        <Pill
          key={g.id}
          active={filters.drlGroupId === g.id}
          onClick={() => onChangeDrlGroup(g.id)}
        >
          {g.shortName}
        </Pill>
      ))}
    </div>

    {filters.viewMode === 'cards' && (
      <div className="status-seg" style={{ marginBottom: 12 }}>
        <button
          type="button"
          className={`seg-btn${filters.statusTab === 'suggested' ? ' active' : ''}`}
          onClick={() => onChangeStatusTab('suggested')}
        >
          Gợi ý ({statusCounts.suggested})
        </button>
        <button
          type="button"
          className={`seg-btn${filters.statusTab === 'saved' ? ' active' : ''}`}
          onClick={() => onChangeStatusTab('saved')}
        >
          Đã chốt (+) {statusCounts.saved}
        </button>
        <button
          type="button"
          className={`seg-btn${filters.statusTab === 'skipped' ? ' active' : ''}`}
          onClick={() => onChangeStatusTab('skipped')}
        >
          Đã bỏ qua (−) {statusCounts.skipped}
        </button>
      </div>
    )}

    {filters.viewMode === 'table' ? (
      <div className="drs-table-wrap">
        <table className="drs-table">
          <thead>
            <tr>
              <th>Mã &amp; Tên hoạt động</th>
              <th>Thời gian</th>
              <th>Đơn vị</th>
              <th>Tiêu chí ĐRL / Green</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {filteredActivities.length ? (
              filteredActivities.map((act) => {
                const grp = drlGroups.find((g) => g.id === act.drlGroupId) || drlGroups[0];
                const isSaved = act.userStatus === 'saved';

                return (
                  <tr key={act.id}>
                    <td style={{ minWidth: 230 }}>
                      {act.activityCode && (
                        <div style={{ marginBottom: 4 }}>
                          <span className="drs-code-pill">{act.activityCode}</span>
                        </div>
                      )}
                      <b style={{ display: 'block', lineHeight: 1.35, marginBottom: 2 }}>
                        {act.title}
                      </b>
                      <small style={{ color: 'var(--text-secondary)', fontSize: 11 }}>
                        {grp?.shortName || 'ĐRL'} · +{act.drlPoints}đ · {act.location}
                      </small>
                    </td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: 11.5 }}>
                      <div>{formatEventRange(act.eventStartAt, act.eventEndAt)}</div>
                      <small style={{ color: 'var(--text-secondary)' }}>
                        Hạn ĐK: {formatTimeHM(act.regDeadlineAt)}
                      </small>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <b style={{ display: 'block', fontSize: 11.5 }}>
                        {act.unitCode || 'COB.KQM'}
                      </b>
                      <small style={{ color: 'var(--text-secondary)', fontSize: 10.5 }}>
                        {act.organizer}
                      </small>
                    </td>
                    <td>
                      <div className="drs-badge-row">
                        {(act.drsCriteriaCodes || []).map((code) => (
                          <span key={code} className="drs-criteria-pill">
                            ĐRL {code}
                          </span>
                        ))}
                        {(act.greenCampusCodes || []).map((gc) => (
                          <span key={gc} className="drs-green-pill">
                            Green {gc}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
                        <span className="drs-status-pill">
                          {act.drsStatus || 'Đang mở đăng ký'}
                        </span>
                        <Badge variant={act.hasConflict ? 'conflict' : 'free'}>
                          {act.hasConflict ? 'Trùng lịch' : 'Trống lịch'}
                        </Badge>
                      </div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        {isSaved ? (
                          <Button variant="success" onClick={() => onRestore(act.id)}>
                            Đã chốt ✓
                          </Button>
                        ) : (
                          <Button variant="primary" onClick={() => onCommit(act.id)}>
                            + Chốt
                          </Button>
                        )}
                        <Button onClick={() => onOpenQuickView(act.id)}>Chi tiết</Button>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: 20, color: 'var(--text-secondary)' }}>
                  Không có hoạt động nào khớp bộ lọc.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    ) : (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
        {filteredActivities.length ? (
          filteredActivities.map((act, idx) => {
            const isHero = idx === 0 && filters.statusTab === 'suggested';
            const grp = drlGroups.find((g) => g.id === act.drlGroupId) || drlGroups[0];
            const cd = formatCountdown(act.regDeadlineAt, referenceNow);

            return (
              <article
                key={act.id}
                className={`act-card${isHero ? ' is-hero' : ''}`}
                onClick={() => onOpenQuickView(act.id)}
              >
                <div className="act-card-top">
                  <Badge>
                    <Icon name="clock" size={11} /> {cd.long}
                  </Badge>
                  <Badge>
                    {grp?.shortName || 'ĐRL'} · +{act.drlPoints}đ
                  </Badge>
                  <Badge variant={act.hasConflict ? 'conflict' : 'free'}>
                    <Icon name={act.hasConflict ? 'alert' : 'check'} size={11} />{' '}
                    {act.conflictSummary}
                  </Badge>
                  {grp?.done && <Badge variant="done-drl">Đủ ĐRL</Badge>}
                </div>

                {(act.activityCode ||
                  act.drsStatus ||
                  act.drsCriteriaCodes?.length ||
                  act.greenCampusCodes?.length) && (
                  <div className="drs-badge-row">
                    {act.activityCode && <span className="drs-code-pill">{act.activityCode}</span>}
                    {act.drsStatus && <span className="drs-status-pill">{act.drsStatus}</span>}
                    {(act.drsCriteriaCodes || []).map((code) => (
                      <span key={code} className="drs-criteria-pill">
                        ĐRL {code}
                      </span>
                    ))}
                    {(act.greenCampusCodes || []).map((gc) => (
                      <span key={gc} className="drs-green-pill">
                        Green {gc}
                      </span>
                    ))}
                  </div>
                )}

                <div>
                  <div className="act-title">{act.title}</div>
                  <div className="act-meta-line">
                    {formatPublishedAgo(act.publishedAt, referenceNow)} · {act.organizer} ·{' '}
                    {act.topic}
                  </div>
                </div>

                <div className="act-desc">{act.description}</div>

                <div className="act-benefit">
                  <Icon name="award" size={13} /> {stripLeadingEmoji(act.benefits)}
                </div>

                <div className="act-grid-info">
                  <div>
                    <small style={{ opacity: 0.75, display: 'block' }}>
                      Diễn ra ({act.durationMinutes}p)
                    </small>
                    <b>{formatEventRange(act.eventStartAt, act.eventEndAt)}</b>
                  </div>
                  <div>
                    <small style={{ opacity: 0.75, display: 'block' }}>Địa điểm · Hạn ĐK</small>
                    <b>
                      {act.location} · {formatTimeHM(act.regDeadlineAt)}
                    </b>
                  </div>
                </div>

                <ActivityActionBar
                  activity={act}
                  onSkip={onSkip}
                  onCommit={onCommit}
                  onRestore={onRestore}
                  onRegister={onRegister}
                />
              </article>
            );
          })
        ) : (
          <div
            style={{
              fontSize: '12.5px',
              color: 'var(--text-secondary)',
              padding: '16px 0',
              textAlign: 'center',
            }}
          >
            Không có hoạt động nào khớp bộ lọc.
          </div>
        )}
      </div>
    )}
  </div>
);
