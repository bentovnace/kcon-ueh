import React, { useEffect, useRef, useState } from 'react';
import { ErrorBoundary } from './components/atoms';
import { NotificationBanner } from './components/molecules';
import { QuickViewModal, StudioHeader } from './components/organisms';
import { BtcAdminPage, LoginPage, StudentPortalPage } from './pages';
import { kconApi } from './services/api';
import { KconProvider, useKconStore } from './store';

const KconShell: React.FC = () => {
  const {
    snapshot,
    activeTab,
    filters,
    referenceNow,
    sheetOpen,
    sheetTab,
    sheetActivityId,
    sheetDayIdx,
    pushBannerNotif,
    toastMessage,
    switchTab,
    logout,
    handleNotifAction,
    dismissPushBanner,
    closeSheet,
    setSheetTab,
    setSheetActivityId,
    setSheetDayIdx,
    commitActivity,
    skipActivity,
    restoreActivity,
    registerActivity,
  } = useKconStore();

  return (
    <div className="wrap">
      {activeTab === 'tab-login' ? (
        snapshot.auth.isSignedIn ? (
          <div className="login-floating-bar">
            <button
              type="button"
              className="pill-btn"
              onClick={() =>
                switchTab(snapshot.auth.role === 'btc' ? 'tab-web-admin' : 'tab-web-student')
              }
            >
              Về Cổng {snapshot.auth.role === 'btc' ? 'BTC Admin' : 'Sinh viên'}
            </button>
          </div>
        ) : null
      ) : (
        <StudioHeader
          activeTab={activeTab}
          onSwitchTab={switchTab}
          auth={snapshot.auth}
          activitiesCount={snapshot.activities.length}
          onLogout={() => void logout()}
        />
      )}

      {activeTab === 'tab-login' && <LoginPage />}
      {activeTab === 'tab-web-student' && <StudentPortalPage />}
      {activeTab === 'tab-web-admin' && <BtcAdminPage />}

      <NotificationBanner
        notification={pushBannerNotif}
        onAction={(id, choice) => void handleNotifAction(id, choice)}
        onDismiss={dismissPushBanner}
      />

      <QuickViewModal
        open={sheetOpen}
        tab={sheetTab}
        activityId={sheetActivityId}
        selectedDayIdx={sheetDayIdx}
        activities={snapshot.activities}
        drlGroups={snapshot.drlGroups}
        personalEvents={snapshot.personalEvents}
        totalDrlScore={snapshot.totalDrlScore}
        referenceNow={referenceNow}
        weekOffset={filters.weekOffset}
        onClose={closeSheet}
        onChangeTab={setSheetTab}
        onSelectActivity={setSheetActivityId}
        onSelectDay={setSheetDayIdx}
        onCommit={(id) => void commitActivity(id)}
        onSkip={(id) => void skipActivity(id)}
        onRestore={(id) => void restoreActivity(id)}
        onRegister={(id) => void registerActivity(id)}
      />

      <div className={`toast${toastMessage ? ' show' : ''}`}>{toastMessage || ''}</div>
    </div>
  );
};

interface MobileOAuthCallbackParams {
  code: string;
  error: string;
  state: string;
}

function getMobileOAuthCallbackParams(): MobileOAuthCallbackParams | null {
  if (typeof window === 'undefined') return null;
  const search = new URLSearchParams(window.location.search);
  const state = search.get('state') || '';
  const code = search.get('code') || '';
  const error = search.get('error') || '';
  if (!state.startsWith('kcon_mobile_') || (!code && !error)) {
    return null;
  }
  return { code, error, state };
}

const MobileOAuthBridge: React.FC<{ params: MobileOAuthCallbackParams }> = ({ params }) => {
  const [status, setStatus] = useState<'exchanging' | 'done' | 'error'>(
    params.error ? 'error' : 'exchanging'
  );
  const [message, setMessage] = useState<string>(
    params.error
      ? 'Đã hủy hoặc không thể đăng nhập Google.'
      : 'Đang xác thực Google & đồng bộ Calendar 2 chiều...'
  );
  const [detail, setDetail] = useState<string>('');
  const ranRef = useRef(false);

  useEffect(() => {
    if (ranRef.current || params.error || !params.code) return;
    ranRef.current = true;

    const redirectUri = window.location.origin;
    window.history.replaceState({}, '', '/');

    void (async () => {
      try {
        const res = await fetch(`${kconApi.baseUrl}/api/auth/google/exchange`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
          body: JSON.stringify({
            code: params.code,
            redirectUri,
            state: params.state,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          auth?: { userEmail?: string; userName?: string };
          syncedEventsCount?: number;
          pushedCount?: number;
          calendarError?: string | null;
          error?: { message?: string };
        };
        if (!res.ok) {
          throw new Error(data?.error?.message || `HTTP ${res.status}`);
        }
        setStatus('done');
        setMessage(`Đã đăng nhập ${data.auth?.userName || 'Sinh viên UEH'}`);
        setDetail(
          data.calendarError
            ? `⚠ ${data.calendarError}`
            : `Đã kết nối Google Calendar (${data.syncedEventsCount ?? 0} sự kiện · +${data.pushedCount ?? 0} lịch phụ)`
        );
        window.location.href = 'kcon://auth-callback?ok=1';
      } catch (err) {
        setStatus('error');
        setMessage(err instanceof Error ? err.message : 'Xác thực Google thất bại.');
      }
    })();
  }, [params]);

  const deepLinkHref =
    status === 'done' ? 'kcon://auth-callback?ok=1' : 'kcon://auth-callback?ok=0';

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        background: 'linear-gradient(145deg, #fff5ee 0%, #f4f6ff 100%)',
        fontFamily: "'Be Vietnam Pro', system-ui, sans-serif",
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 420,
          background: '#ffffff',
          borderRadius: 24,
          padding: 28,
          boxShadow: '0 20px 50px rgba(15, 23, 42, 0.08)',
          border: '1px solid rgba(15, 23, 42, 0.08)',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '6px 12px',
            borderRadius: 999,
            background: '#fff2ea',
            color: '#e0531f',
            fontWeight: 700,
            fontSize: 12,
            marginBottom: 14,
          }}
        >
          KCON · Google Calendar Sync
        </div>
        <h1 style={{ fontSize: 18, fontWeight: 800, color: '#1e1915', margin: '0 0 8px' }}>
          {message}
        </h1>
        {detail ? (
          <p style={{ fontSize: 13, color: '#6b625c', margin: '0 0 20px' }}>{detail}</p>
        ) : null}
        {status !== 'exchanging' ? (
          <a
            href={deepLinkHref}
            style={{
              display: 'inline-block',
              marginTop: 8,
              padding: '12px 22px',
              borderRadius: 999,
              background: '#191716',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: 14,
              textDecoration: 'none',
            }}
          >
            {status === 'done' ? 'Mở lại ứng dụng KCON' : 'Quay lại ứng dụng KCON'}
          </a>
        ) : null}
      </div>
    </div>
  );
};

export function App() {
  const [mobileOAuth] = useState<MobileOAuthCallbackParams | null>(() =>
    getMobileOAuthCallbackParams()
  );

  if (mobileOAuth) {
    return (
      <ErrorBoundary>
        <MobileOAuthBridge params={mobileOAuth} />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <KconProvider>
        <KconShell />
      </KconProvider>
    </ErrorBoundary>
  );
}

export default App;
