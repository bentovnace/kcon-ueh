import React from 'react';
import type { AuthState, KconCalendarEvent } from '../../types/kcon';
import { formatEventRange, GCAL_CALENDAR_NAME } from '../../utils/time';
import { Button, Icon, StatusDot } from '../atoms';

export interface GcalSyncDrawerProps {
  open: boolean;
  previewOpen: boolean;
  auth: AuthState;
  calendarEvents: KconCalendarEvent[];
  onCloseDrawer: () => void;
  onTogglePreview: () => void;
  onConnect: () => void;
  onSyncNow: () => void;
  onDisconnect: () => void;
  onDeleteCalEvent: (calEventId: string) => void;
}

export const GcalSyncDrawer: React.FC<GcalSyncDrawerProps> = ({
  open,
  previewOpen,
  auth,
  calendarEvents,
  onCloseDrawer,
  onTogglePreview,
  onConnect,
  onSyncNow,
  onDisconnect,
  onDeleteCalEvent,
}) => {
  if (!open) return null;

  const statusText = auth.lastError
    ? auth.lastError
    : auth.connected
      ? 'Đã kết nối'
      : 'Chưa kết nối';

  return (
    <div className="bento-card" id="webGcalDrawer">
      <div className="bento-card-head">
        <h3>
          <Icon name="calendar" size={16} /> Google Calendar
        </h3>
        <Button onClick={onCloseDrawer}>Thu gọn</Button>
      </div>

      <div className="gcal-panel">
        <div className="gcal-mode-row" style={{ flexWrap: 'wrap' }}>
          {auth.connected ? (
            <>
              <Button variant="success" onClick={onSyncNow}>
                <Icon name="refresh" size={13} /> Đồng bộ
              </Button>
              <Button onClick={onDisconnect}>Ngắt</Button>
            </>
          ) : (
            <>
              <Button variant="primary" onClick={onConnect}>
                <Icon name="link" size={13} /> Kết nối
              </Button>
              <Button variant="soft" onClick={onSyncNow}>
                <Icon name="refresh" size={13} /> Đồng bộ
              </Button>
            </>
          )}

          <Button
            onClick={onTogglePreview}
            style={{ marginLeft: 'auto', padding: '5.5px 9px', fontSize: 11 }}
          >
            <Icon name={previewOpen ? 'chevronDown' : 'chevronRight'} size={12} />
            Lịch phụ ({calendarEvents.length})
          </Button>
        </div>

        <div
          style={{
            fontSize: 12,
            color: auth.lastError ? 'var(--urgency-hot)' : 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <StatusDot
            color={
              auth.lastError
                ? 'var(--urgency-hot)'
                : auth.connected
                  ? 'var(--emerald)'
                  : 'var(--brand)'
            }
          />
          <span>{statusText}</span>
        </div>

        {previewOpen && (
          <div className="gcal-cal-list">
            <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-secondary)' }}>
              Lịch phụ &quot;{GCAL_CALENDAR_NAME}&quot; ({calendarEvents.length} sự kiện)
            </div>
            {calendarEvents.length ? (
              calendarEvents.map((ce) => (
                <div key={ce.id} className="gcal-cal-item">
                  <div style={{ minWidth: 0 }}>
                    <b>{ce.summary}</b>
                    <small>
                      {formatEventRange(ce.startAt, ce.endAt)} · {ce.reminderText}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="step-mini"
                    onClick={() => onDeleteCalEvent(ce.id)}
                    title="Xóa sự kiện khỏi lịch phụ Google Calendar"
                  >
                    Xóa khỏi lịch
                  </button>
                </div>
              ))
            ) : (
              <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                Chưa có sự kiện nào trong lịch phụ KCON.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
