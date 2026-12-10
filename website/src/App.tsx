import React from 'react';
import { THEME_LIST } from './design-system/tokens';
import { ErrorBoundary } from './components/atoms';
import { NotificationBanner } from './components/molecules';
import { QuickViewModal, StudioHeader } from './components/organisms';
import { BtcAdminPage, LoginPage, StudentPortalPage } from './pages';
import { KconProvider, useKconStore } from './store';

const KconShell: React.FC = () => {
  const {
    snapshot,
    theme,
    activeTab,
    filters,
    referenceNow,
    sheetOpen,
    sheetTab,
    sheetActivityId,
    sheetDayIdx,
    pushBannerNotif,
    toastMessage,
    setTheme,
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
        <div className="login-floating-bar">
          {snapshot.auth.isSignedIn && (
            <button
              type="button"
              className="pill-btn"
              onClick={() =>
                switchTab(snapshot.auth.role === 'btc' ? 'tab-web-admin' : 'tab-web-student')
              }
            >
              Về Cổng {snapshot.auth.role === 'btc' ? 'BTC Admin' : 'Sinh viên'}
            </button>
          )}
          <div className="theme-dots" aria-label="Chọn giao diện KCON">
            {THEME_LIST.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`theme-swatch-btn${theme === t.id ? ' active' : ''}`}
                onClick={() => setTheme(t.id)}
                title={t.label}
                aria-label={`Giao diện ${t.label}`}
              >
                <span className="swatch" style={{ background: t.swatch }} />
              </button>
            ))}
          </div>
        </div>
      ) : (
        <StudioHeader
          activeTab={activeTab}
          onSwitchTab={switchTab}
          activeTheme={theme}
          onSetTheme={setTheme}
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

export function App() {
  return (
    <ErrorBoundary>
      <KconProvider>
        <KconShell />
      </KconProvider>
    </ErrorBoundary>
  );
}

export default App;
