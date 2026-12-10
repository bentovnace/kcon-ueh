import React from 'react';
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
      <StudioHeader
        activeTab={activeTab}
        onSwitchTab={switchTab}
        activeTheme={theme}
        onSetTheme={setTheme}
        auth={snapshot.auth}
        activitiesCount={snapshot.activities.length}
        onLogout={() => void logout()}
      />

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
