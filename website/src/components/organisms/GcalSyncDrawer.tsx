import React, { useRef } from 'react';
import { kconApi } from '../../services/api';
import type { AuthState, KconCalendarEvent, UehProviderStatus } from '../../types/kcon';
import { formatEventRange, GCAL_CALENDAR_NAME } from '../../utils/time';
import { Button, Icon, Input, StatusDot } from '../atoms';

export interface GcalSyncDrawerProps {
  open: boolean;
  previewOpen: boolean;
  auth: AuthState;
  uehProviderStatus: UehProviderStatus;
  calendarEvents: KconCalendarEvent[];
  clientId: string;
  onChangeClientId: (val: string) => void;
  onCloseDrawer: () => void;
  onTogglePreview: () => void;
  onConnect: () => void;
  onSyncNow: () => void;
  onDisconnect: () => void;
  onDeleteCalEvent: (calEventId: string) => void;
  onImportIcs: (icsText: string) => void;
}

export const GcalSyncDrawer: React.FC<GcalSyncDrawerProps> = ({
  open,
  previewOpen,
  auth,
  uehProviderStatus,
  calendarEvents,
  clientId,
  onChangeClientId,
  onCloseDrawer,
  onTogglePreview,
  onConnect,
  onSyncNow,
  onDisconnect,
  onDeleteCalEvent,
  onImportIcs,
}) => {
  const icsInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const providerLabel =
    uehProviderStatus.mode === 'official-ueh'
      ? 'UEH Official API Adapter'
      : 'UEH Google Workspace (@st.ueh.edu.vn)';

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    onImportIcs(text);
    e.target.value = '';
  };

  return (
    <div className="bento-card" id="webGcalDrawer">
      <div className="bento-card-head">
        <h3>
          <Icon name="calendar" size={16} /> Đồng bộ Google Calendar (&quot;{GCAL_CALENDAR_NAME}&quot;)
        </h3>
        <Button onClick={onCloseDrawer}>Thu gọn</Button>
      </div>

      <div className="gcal-panel">
        <div className="gcal-mode-row" style={{ flexWrap: 'wrap' }}>
          <span className="kcon-btn active" style={{ padding: '5.5px 9px', fontSize: 11, cursor: 'default' }}>
            <Icon name="calendar" size={12} /> Google Calendar
          </span>
          <span
            style={{
              fontSize: 11,
              color: 'var(--text-secondary)',
              fontWeight: 600,
              padding: '4px 8px',
              borderRadius: 999,
              background: 'var(--surface-subtle)',
              border: '1px solid var(--line)',
            }}
          >
            {providerLabel}
          </span>
          <input
            ref={icsInputRef}
            type="file"
            accept=".ics,text/calendar"
            style={{ display: 'none' }}
            onChange={(e) => void handleFileChange(e)}
          />
          <Button
            variant="soft"
            style={{ padding: '5.5px 10px', fontSize: 11 }}
            onClick={() => icsInputRef.current?.click()}
          >
            <Icon name="calendar" size={12} /> Nhập lịch .ics UEH
          </Button>
          <a
            href={`${kconApi.baseUrl}/api/docs`}
            target="_blank"
            rel="noreferrer"
            className="kcon-btn"
            style={{ padding: '5.5px 10px', fontSize: 11, textDecoration: 'none' }}
          >
            <Icon name="external" size={11} /> API Docs
          </a>
          <Button
            onClick={onTogglePreview}
            style={{ marginLeft: 'auto', padding: '5.5px 9px', fontSize: 11 }}
          >
            <Icon name={previewOpen ? 'chevronDown' : 'chevronRight'} size={12} />
            Lịch phụ ({calendarEvents.length})
          </Button>
        </div>

        <div className="gcal-input-row">
          <Input
            id="webGcalClientIdInput"
            type="text"
            value={clientId}
            onChange={(e) => onChangeClientId(e.target.value)}
            placeholder="Google OAuth Client ID (xxx.apps.googleusercontent.com)"
          />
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
              <Button variant="soft" onClick={onSyncNow} title="Đồng bộ lịch">
                <Icon name="refresh" size={13} />
              </Button>
            </>
          )}
        </div>

        <div
          style={{
            fontSize: 11,
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <StatusDot color={auth.connected ? 'var(--emerald)' : 'var(--brand)'} />
          <span>{auth.syncStatusText}</span>
        </div>

        {auth.lastError && (
          <div className="gcal-diag">
            <Icon name="alert" size={13} /> {auth.lastError}
          </div>
        )}

        {previewOpen && (
          <div className="gcal-cal-list">
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>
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
