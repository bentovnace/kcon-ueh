import React, { useState } from 'react';
import { StudentPortalTemplate, type StudentSubNav } from '../components/templates';
import { useKconStore } from '../store';

export const StudentPortalPage: React.FC = () => {
  const {
    snapshot,
    uehProviderStatus,
    filters,
    referenceNow,
    clientId,
    filteredActivities,
    topics,
    semesters,
    units,
    drsStatuses,
    statusCounts,
    setFilters,
    resetActivityFilters,
    setClientId,
    switchTab,
    logout,
    commitActivity,
    skipActivity,
    restoreActivity,
    registerActivity,
    updateDrlScore,
    toggleIncludeCompletedDrl,
    syncCalendarNow,
    importIcsTimetable,
    connectGcalPrompt,
    disconnectGcal,
    deleteCalendarEvent,
    openSheet,
    showToast,
  } = useKconStore();

  const [subNav, setSubNav] = useState<StudentSubNav>('overview');
  const [gcalDrawerOpen, setGcalDrawerOpen] = useState(false);
  const [gcalPreviewOpen, setGcalPreviewOpen] = useState(false);

  const handleSubNav = (sub: StudentSubNav) => {
    setSubNav(sub);
    if (sub === 'gcal') {
      setGcalDrawerOpen((v) => !v);
    } else if (sub === 'opportunities') {
      document
        .getElementById('webStudentOpportunities')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (sub === 'drl') {
      document
        .getElementById('webStudentDrl')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (sub === 'overview') {
      document
        .getElementById('tab-web-student')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <StudentPortalTemplate
      subNav={subNav}
      gcalDrawerOpen={gcalDrawerOpen}
      gcalPreviewOpen={gcalPreviewOpen}
      auth={snapshot.auth}
      uehProviderStatus={uehProviderStatus}
      clientId={clientId}
      drlGroups={snapshot.drlGroups}
      totalDrlScore={snapshot.totalDrlScore}
      personalEvents={snapshot.personalEvents}
      activities={snapshot.activities}
      filteredActivities={filteredActivities}
      kconCalendarEvents={snapshot.kconCalendarEvents}
      filters={filters}
      topics={topics}
      semesters={semesters}
      units={units}
      drsStatuses={drsStatuses}
      statusCounts={statusCounts}
      referenceNow={referenceNow}
      onSubNav={handleSubNav}
      onLogout={() => void logout()}
      onOpenLogin={() => switchTab('tab-login')}
      onChangeClientId={setClientId}
      onToggleGcalPreview={() => setGcalPreviewOpen((v) => !v)}
      onConnectGcal={connectGcalPrompt}
      onSyncGcalNow={() => void syncCalendarNow()}
      onDisconnectGcal={() => void disconnectGcal()}
      onDeleteCalEvent={(calId) => void deleteCalendarEvent(calId)}
      onImportIcs={(icsText) => void importIcsTimetable(icsText)}
      onShiftWeek={(delta) =>
        setFilters((prev) => ({
          ...prev,
          weekOffset: delta === 0 ? 0 : prev.weekOffset + delta,
        }))
      }
      onOpenQuickView={(actId) => openSheet('detail', actId)}
      onChangeTopic={(topic) => setFilters((prev) => ({ ...prev, topic }))}
      onChangeDrlGroup={(drlGroupId) => setFilters((prev) => ({ ...prev, drlGroupId }))}
      onChangeStatusTab={(statusTab) => setFilters((prev) => ({ ...prev, statusTab }))}
      onChangeSearch={(search) => setFilters((prev) => ({ ...prev, search }))}
      onChangeSemester={(semester) => setFilters((prev) => ({ ...prev, semester }))}
      onChangeUnit={(unitCode) => setFilters((prev) => ({ ...prev, unitCode }))}
      onChangeDrsStatus={(drsStatus) => setFilters((prev) => ({ ...prev, drsStatus }))}
      onToggleGreenCampus={() =>
        setFilters((prev) => ({ ...prev, greenCampusOnly: !prev.greenCampusOnly }))
      }
      onChangeViewMode={(viewMode) => setFilters((prev) => ({ ...prev, viewMode }))}
      onResetFilters={resetActivityFilters}
      onCommitActivity={(id) => void commitActivity(id)}
      onSkipActivity={(id) => void skipActivity(id)}
      onRestoreActivity={(id) => void restoreActivity(id)}
      onRegisterActivity={(id) => void registerActivity(id)}
      onToggleIncludeCompleted={toggleIncludeCompletedDrl}
      onStepDrlScore={(groupId, delta) => {
        const grp = snapshot.drlGroups.find((g) => g.id === groupId);
        if (grp) void updateDrlScore(groupId, grp.score + delta);
      }}
      onCapDrlScore={(groupId) => {
        const grp = snapshot.drlGroups.find((g) => g.id === groupId);
        if (grp) void updateDrlScore(groupId, grp.max);
      }}
      onQuickFilterMissingDrl={() => {
        setFilters((prev) => ({
          ...prev,
          statusTab: 'suggested',
          includeCompletedDrl: false,
          drlGroupId: 'all',
        }));
        document
          .getElementById('webStudentOpportunities')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        showToast('Đã lọc các kèo thuộc nhóm ĐRL còn thiếu');
      }}
      onQuickViewSkipped={() => {
        setFilters((prev) => ({ ...prev, statusTab: 'skipped' }));
        document
          .getElementById('webStudentOpportunities')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }}
      onQuickOpenDrs={() => {
        document
          .getElementById('webStudentDrl')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        openSheet('drl');
      }}
      onQuickOpenCal={() => {
        setGcalDrawerOpen(true);
        setGcalPreviewOpen(true);
        window.setTimeout(() => {
          document
            .getElementById('webGcalDrawer')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 50);
      }}
    />
  );
};
