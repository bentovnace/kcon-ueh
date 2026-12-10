import React from 'react';
import type { DrlGroup, KconActivity, PersonalEvent, SheetTab } from '../../types/kcon';
import {
  formatCountdown,
  formatEventRange,
  formatTimeHM,
  getActiveWeekRange,
} from '../../utils/time';
import { stripLeadingEmoji } from '../../utils/validation';
import { Badge } from '../atoms';

export interface QuickViewModalProps {
  open: boolean;
  tab: SheetTab;
  activityId: string | null;
  selectedDayIdx: number;
  activities: KconActivity[];
  drlGroups: DrlGroup[];
  personalEvents: PersonalEvent[];
  totalDrlScore: number;
  referenceNow: Date;
  weekOffset: number;
  onClose: () => void;
  onChangeTab: (tab: SheetTab) => void;
  onSelectActivity: (id: string) => void;
  onSelectDay: (dayIdx: number) => void;
  onCommit: (id: string) => void;
  onSkip: (id: string) => void;
  onRestore: (id: string) => void;
  onRegister: (id: string) => void;
}

const SHEET_TITLES: Record<SheetTab, string> = {
  detail: 'Hoạt động KQM',
  week: 'Lịch tuần này',
  drl: 'Tiến độ rèn luyện',
  saved: 'Đã lưu & bỏ qua',
};

export const QuickViewModal: React.FC<QuickViewModalProps> = ({
  open,
  tab,
  activityId,
  selectedDayIdx,
  activities,
  drlGroups,
  personalEvents,
  totalDrlScore,
  referenceNow,
  weekOffset,
  onClose,
  onChangeTab,
  onSelectActivity,
  onSelectDay,
  onCommit,
  onSkip,
  onRestore,
  onRegister,
}) => {
  const act = activities.find((a) => a.id === activityId) || activities[0] || null;
  const weekRange = getActiveWeekRange(referenceNow, weekOffset);

  const renderDetailTab = () => {
    if (!act) {
      return (
        <div style={{ fontSize: 13, color: 'var(--muted)', padding: '16px 0' }}>
          Chưa có hoạt động nào.
        </div>
      );
    }
    const grp = drlGroups.find((g) => g.id === act.drlGroupId) || drlGroups[0];
    const cd = formatCountdown(act.regDeadlineAt, referenceNow);

    return (
      <>
        <div className="ev-switcher">
          {activities.map((e) => (
            <button
              key={e.id}
              type="button"
              className={`glass-pill${e.id === act.id ? ' active' : ''}`}
              onClick={() => onSelectActivity(e.id)}
            >
              {e.shortTitle}
            </button>
          ))}
        </div>

        <div className="d-meta-top">
          <Badge variant="soft">{cd.long}</Badge>
          <span className="glass-pill" style={{ cursor: 'default' }}>
            {grp?.shortName || 'ĐRL'} · +{act.drlPoints}đ ĐRL
          </span>
          <span
            className="glass-pill"
            style={{
              cursor: 'default',
              color: act.hasConflict ? '#d97706' : '#15803d',
            }}
          >
            {act.hasConflict ? `⚠ ${act.conflictSummary}` : `✓ ${act.conflictSummary}`}
          </span>
        </div>

        <div className="d-title">{act.title}</div>
        <div className="d-posted">
          {act.organizer} · {act.topic}
        </div>
        <div className="d-desc">{act.description}</div>
        <div className="d-benefit-glass">{stripLeadingEmoji(act.benefits)}</div>

        <div className="drs-meta-grid">
          <div>
            <small>Mã hoạt động</small>
            <b style={{ fontFamily: 'ui-monospace, monospace', fontSize: 10.5 }}>
              {act.activityCode || act.id}
            </b>
          </div>
          <div>
            <small>Học kỳ · Đơn vị</small>
            <b>
              {act.semester || '2026 - HKC'} · {act.unitCode || 'COB.KQM'}
            </b>
          </div>
          <div>
            <small>Trạng thái DRS</small>
            <b>{act.drsStatus || 'Đang mở đăng ký'}</b>
          </div>
          <div>
            <small>Tiêu chí ĐRL / Green</small>
            <div className="drs-badge-row" style={{ marginTop: 2 }}>
              {(act.drsCriteriaCodes || []).map((c) => (
                <span key={c} className="drs-criteria-pill">
                  ĐRL {c}
                </span>
              ))}
              {(act.greenCampusCodes || []).map((g) => (
                <span key={g} className="drs-green-pill">
                  Green {g}
                </span>
              ))}
              {!act.drsCriteriaCodes?.length && !act.greenCampusCodes?.length && <b>—</b>}
            </div>
          </div>
        </div>

        <div className="d-info-split">
          <div className="d-info-col">
            <small>Thời gian ({act.durationMinutes}p)</small>
            <span>{formatEventRange(act.eventStartAt, act.eventEndAt)}</span>
          </div>
          <div className="d-info-col">
            <small>Địa điểm</small>
            <span>{act.location}</span>
          </div>
        </div>

        <div className="d-actions">
          <button
            type="button"
            className="d-btn skip"
            title="Bỏ qua"
            onClick={() => onSkip(act.id)}
          >
            −
          </button>
          <button
            type="button"
            className="d-btn save"
            onClick={() => (act.userStatus === 'saved' ? onRestore(act.id) : onCommit(act.id))}
          >
            {act.userStatus === 'saved' ? '✓ Đã lưu lịch' : '+ Lưu lịch'}
          </button>
          <button type="button" className="d-btn reg" onClick={() => onRegister(act.id)}>
            {act.registeredClicked ? 'Đã mở ĐK ↗' : 'Đăng ký ↗'}
          </button>
        </div>
      </>
    );
  };

  const renderWeekTab = () => {
    const daysMap: Array<
      Array<{ timeMs: number; time: string; title: string; type: 'class' | 'kcon'; activityId: string | null }>
    > = Array.from({ length: 7 }, () => []);

    for (const pe of personalEvents) {
      const ms = new Date(pe.startAt).getTime();
      const idx = weekRange.days.findIndex((d) => ms >= d.startMs && ms <= d.endMs);
      if (idx >= 0) {
        daysMap[idx].push({
          timeMs: ms,
          time: formatTimeHM(pe.startAt),
          title: pe.title,
          type: 'class',
          activityId: null,
        });
      }
    }

    for (const item of activities) {
      if (item.userStatus === 'skipped') continue;
      const grp = drlGroups.find((g) => g.id === item.drlGroupId) || drlGroups[0];
      const dlMs = new Date(item.regDeadlineAt).getTime();
      const dlIdx = weekRange.days.findIndex((d) => dlMs >= d.startMs && dlMs <= d.endMs);
      if (dlIdx >= 0) {
        daysMap[dlIdx].push({
          timeMs: dlMs,
          time: formatTimeHM(item.regDeadlineAt),
          title: `Hạn đóng đơn ${item.shortTitle} (KCON)`,
          type: 'kcon',
          activityId: item.id,
        });
      }
      const evMs = new Date(item.eventStartAt).getTime();
      const evIdx = weekRange.days.findIndex((d) => evMs >= d.startMs && evMs <= d.endMs);
      if (evIdx >= 0) {
        const tag =
          item.userStatus === 'saved' ? 'Đã chốt' : item.hasConflict ? 'Trùng lịch' : 'Gợi ý';
        daysMap[evIdx].push({
          timeMs: evMs,
          time: formatTimeHM(item.eventStartAt),
          title: `${item.shortTitle} · +${item.drlPoints}đ ${grp?.shortName || 'ĐRL'} (${tag})`,
          type: 'kcon',
          activityId: item.id,
        });
      }
    }

    daysMap.forEach((arr) => arr.sort((a, b) => a.timeMs - b.timeMs));
    const items = daysMap[selectedDayIdx] || [];

    return (
      <>
        <div className="wk-strip">
          {weekRange.days.map((d, i) => (
            <div
              key={d.idx}
              className={`wk-day${i === selectedDayIdx ? ' active' : ''}`}
              onClick={() => onSelectDay(i)}
            >
              {d.label}
              <b>{d.dateNum}</b>
            </div>
          ))}
        </div>
        <div className="tl-rail">
          {items.length ? (
            items.map((it, idx) => (
              <div
                key={`${it.time}-${idx}`}
                className={`tl-node${it.type === 'kcon' ? ' is-kcon' : ''}`}
                style={it.activityId ? { cursor: 'pointer' } : undefined}
                onClick={() => {
                  if (it.activityId) {
                    onSelectActivity(it.activityId);
                    onChangeTab('detail');
                  }
                }}
              >
                <span className="tl-time">{it.time}</span>
                <span className="tl-title">{it.title}</span>
              </div>
            ))
          ) : (
            <div style={{ fontSize: '12.5px', color: 'var(--muted)', padding: '12px 0' }}>
              Trống lịch cả ngày — sẵn sàng săn kèo KCON!
            </div>
          )}
        </div>
      </>
    );
  };

  const renderDrlTab = () => {
    const missing = drlGroups.filter((g) => !g.done);
    const completed = drlGroups.filter((g) => g.done);
    const circ = 2 * Math.PI * 38;
    const dashOffset = circ * (1 - totalDrlScore / 100);

    return (
      <>
        <div className="drl-hero">
          <div className="ring-wrap">
            <svg width="92" height="92" viewBox="0 0 92 92">
              <circle
                cx="46"
                cy="46"
                r="38"
                fill="none"
                stroke="rgba(31,27,24,0.1)"
                strokeWidth="7"
              />
              <circle
                cx="46"
                cy="46"
                r="38"
                fill="none"
                stroke="var(--brand)"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circ.toFixed(1)}
                strokeDashoffset={dashOffset.toFixed(1)}
              />
            </svg>
            <div className="ring-center">
              <b>{totalDrlScore}</b>
              <small>/ 100đ</small>
            </div>
          </div>
          <div className="drl-hero-copy">
            <b>{missing.length ? `Còn thiếu ${missing.length} nhóm` : 'Đã đủ 5/5 nhóm ĐRL ✓'}</b>
            <span>
              {missing.length
                ? 'Hoàn thành thêm hoạt động ở các nhóm còn thiếu để đạt mức Xuất sắc.'
                : 'Xuất sắc! Bạn đã hoàn thành toàn bộ chỉ tiêu ĐRL kỳ này.'}
            </span>
          </div>
          <img
            className="drl-hero-dino"
            src="/mascots/dino-orange-trophy.png"
            alt="Mascot KCON"
          />
        </div>

        <div className="drl-missing-grid">
          {missing.map((g) => (
            <div key={g.id} className="drl-glass-tile">
              <div className="g-score">
                {g.score}
                <span>/{g.max}đ</span>
              </div>
              <div className="g-name">{g.name}</div>
              <div className="drl-thin-bar">
                <div
                  className="drl-thin-fill"
                  style={{ width: `${Math.round((g.score / g.max) * 100)}%` }}
                />
              </div>
              <small>Thiếu {g.max - g.score}đ</small>
            </div>
          ))}
        </div>

        <div className="drl-done-strip">
          <div className="drl-done-label">Đã hoàn thành (tự động ngưng gợi ý)</div>
          <div className="drl-done-pills">
            {completed.length ? (
              completed.map((g) => (
                <span key={g.id} className="done-pill">
                  ✓ {g.name} ({g.score}/{g.max})
                </span>
              ))
            ) : (
              <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                Chưa có nhóm nào đạt trần.
              </span>
            )}
          </div>
        </div>
      </>
    );
  };

  const renderSavedTab = () => {
    const saved = activities.filter((e) => e.userStatus === 'saved');
    const skipped = activities.filter((e) => e.userStatus === 'skipped');

    return (
      <>
        <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--emerald)', marginBottom: 4 }}>
          Đã chốt lịch ({saved.length})
        </div>
        {saved.length ? (
          saved.map((e) => {
            const grp = drlGroups.find((g) => g.id === e.drlGroupId) || drlGroups[0];
            return (
              <div key={e.id} className="saved-row">
                <div>
                  <b>{e.shortTitle}</b>
                  <small>
                    {formatEventRange(e.eventStartAt, e.eventEndAt)} · {grp?.shortName || 'ĐRL'}
                  </small>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="n-btn yes"
                    onClick={() => onRegister(e.id)}
                  >
                    Mở Form
                  </button>
                  <button
                    type="button"
                    className="glass-pill"
                    onClick={() => onRestore(e.id)}
                  >
                    Hủy
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div style={{ fontSize: 12, color: 'var(--muted)', padding: '8px 0' }}>
            Chưa có hoạt động đã lưu.
          </div>
        )}

        <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--muted)', margin: '14px 0 4px' }}>
          Đã bỏ qua ({skipped.length})
        </div>
        {skipped.length ? (
          skipped.map((e) => {
            const grp = drlGroups.find((g) => g.id === e.drlGroupId) || drlGroups[0];
            return (
              <div key={e.id} className="saved-row">
                <div>
                  <b>{e.shortTitle}</b>
                  <small>
                    {formatEventRange(e.eventStartAt, e.eventEndAt)} · {grp?.shortName || 'ĐRL'}
                  </small>
                </div>
                <button
                  type="button"
                  className="glass-pill"
                  onClick={() => onRestore(e.id)}
                >
                  Hoàn tác
                </button>
              </div>
            );
          })
        ) : (
          <div style={{ fontSize: 12, color: 'var(--muted)', padding: '8px 0' }}>
            Không có hoạt động bị bỏ qua.
          </div>
        )}
      </>
    );
  };

  return (
    <div
      className={`sheet-backdrop${open ? ' open' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-hidden={!open}
    >
      <div className="quick-sheet">
        <div className="sheet-handle" />
        <div className="sheet-header">
          <div className="sheet-title-wrap">
            <b>{SHEET_TITLES[tab]}</b>
          </div>
          <button type="button" className="close-x" onClick={onClose} aria-label="Đóng">
            ✕
          </button>
        </div>

        <div className="sheet-body">
          {tab === 'detail' && renderDetailTab()}
          {tab === 'week' && renderWeekTab()}
          {tab === 'drl' && renderDrlTab()}
          {tab === 'saved' && renderSavedTab()}
        </div>

        <div className="sheet-dock-wrap">
          <div className="sheet-tabs">
            {(
              [
                ['detail', 'Chi tiết'],
                ['week', 'Lịch tuần'],
                ['drl', 'ĐRL'],
                ['saved', 'Đã lưu'],
              ] as const
            ).map(([tId, label]) => (
              <button
                key={tId}
                type="button"
                className={`stab${tab === tId ? ' active' : ''}`}
                onClick={() => onChangeTab(tId)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
