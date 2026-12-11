import React from 'react';
import type {
  ActivityUserStatus,
  AuthState,
  DrlGroup,
  FilterState,
  KconActivity,
  KconCalendarEvent,
  PersonalEvent,
} from '../../types/kcon';
import { Button, Icon, StatusDot } from '../atoms';
import { MascotAssistantCard } from '../molecules';
import {
  ActivityFeedSection,
  DrlProgressPanel,
  GcalSyncDrawer,
  WeekTimelineGrid,
} from '../organisms';

export type StudentSubNav = 'overview' | 'opportunities' | 'drl' | 'gcal';

export interface StudentPortalTemplateProps {
  subNav: StudentSubNav;
  gcalDrawerOpen: boolean;
  gcalPreviewOpen: boolean;
  auth: AuthState;
  drlGroups: DrlGroup[];
  totalDrlScore: number;
  personalEvents: PersonalEvent[];
  activities: KconActivity[];
  filteredActivities: KconActivity[];
  kconCalendarEvents: KconCalendarEvent[];
  filters: FilterState;
  topics: string[];
  semesters: string[];
  units: string[];
  drsStatuses: string[];
  statusCounts: Record<ActivityUserStatus, number>;
  referenceNow: Date;
  onSubNav: (sub: StudentSubNav) => void;
  onToggleGcalPreview: () => void;
  onConnectGcal: () => void;
  onSyncGcalNow: () => void;
  onDisconnectGcal: () => void;
  onDeleteCalEvent: (calEventId: string) => void;
  onShiftWeek: (delta: number) => void;
  onOpenQuickView: (activityId: string) => void;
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
  onCommitActivity: (id: string) => void;
  onSkipActivity: (id: string) => void;
  onRestoreActivity: (id: string) => void;
  onRegisterActivity: (id: string) => void;
  onToggleIncludeCompleted: () => void;
  onStepDrlScore: (groupId: string, delta: number) => void;
  onCapDrlScore: (groupId: string) => void;
  onQuickFilterMissingDrl: () => void;
  onQuickViewSkipped: () => void;
  onQuickOpenDrs: () => void;
  onQuickOpenCal: () => void;
}

export const StudentPortalTemplate: React.FC<StudentPortalTemplateProps> = ({
  subNav,
  gcalDrawerOpen,
  gcalPreviewOpen,
  auth,
  drlGroups,
  totalDrlScore,
  personalEvents,
  activities,
  filteredActivities,
  kconCalendarEvents,
  filters,
  topics,
  semesters,
  units,
  drsStatuses,
  statusCounts,
  referenceNow,
  onSubNav,
  onToggleGcalPreview,
  onConnectGcal,
  onSyncGcalNow,
  onDisconnectGcal,
  onDeleteCalEvent,
  onShiftWeek,
  onOpenQuickView,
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
  onCommitActivity,
  onSkipActivity,
  onRestoreActivity,
  onRegisterActivity,
  onToggleIncludeCompleted,
  onStepDrlScore,
  onCapDrlScore,
  onQuickFilterMissingDrl,
  onQuickViewSkipped,
  onQuickOpenDrs,
  onQuickOpenCal,
}) => {
  const isGoogleLive = auth.mode === 'google' && auth.connected;

  return (
    <section id="tab-web-student" aria-label="Website Sinh viên KCON">
      <div className="bento-shell">
        <aside className="bento-rail" aria-label="Điều hướng Website Sinh viên">
          <button
            type="button"
            className={`rail-btn${subNav === 'overview' ? ' active' : ''}`}
            onClick={() => onSubNav('overview')}
            title="Tổng quan"
          >
            <Icon name="home" size={18} />
          </button>
          <button
            type="button"
            className={`rail-btn${subNav === 'opportunities' ? ' active' : ''}`}
            onClick={() => onSubNav('opportunities')}
            title="Cơ hội KQM"
          >
            <Icon name="target" size={18} />
          </button>
          <button
            type="button"
            className={`rail-btn${subNav === 'drl' ? ' active' : ''}`}
            onClick={() => onSubNav('drl')}
            title="Bảng ĐRL"
          >
            <Icon name="barChart" size={18} />
          </button>
          <button
            type="button"
            className={`rail-btn${gcalDrawerOpen ? ' active' : ''}`}
            onClick={() => onSubNav('gcal')}
            title="Đồng bộ Google Calendar"
          >
            <Icon name="calendar" size={18} />
          </button>
        </aside>

        <div className="bento-main">
          <div className="bento-topbar">
            <div className="bento-subnav">
              <Button
                variant={subNav === 'overview' ? 'pill-active' : 'pill'}
                onClick={() => onSubNav('overview')}
              >
                Tổng quan
              </Button>
              <Button
                variant={subNav === 'opportunities' ? 'pill-active' : 'pill'}
                onClick={() => onSubNav('opportunities')}
              >
                Cơ hội KQM
              </Button>
              <Button
                variant={subNav === 'drl' ? 'pill-active' : 'pill'}
                onClick={() => onSubNav('drl')}
              >
                Bảng ĐRL
              </Button>
              <Button
                variant={gcalDrawerOpen ? 'pill-active' : 'pill'}
                onClick={() => onSubNav('gcal')}
              >
                Đồng bộ Google Calendar
              </Button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span
                className={`mode-pill${isGoogleLive ? ' is-live' : ''}`}
                onClick={() => onSubNav('gcal')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') onSubNav('gcal');
                }}
              >
                <StatusDot color="currentColor" />
                {isGoogleLive ? 'Đã kết nối' : 'Chưa kết nối'}
              </span>
            </div>
          </div>

          <GcalSyncDrawer
            open={gcalDrawerOpen}
            previewOpen={gcalPreviewOpen}
            auth={auth}
            calendarEvents={kconCalendarEvents}
            onCloseDrawer={() => onSubNav('gcal')}
            onTogglePreview={onToggleGcalPreview}
            onConnect={onConnectGcal}
            onSyncNow={onSyncGcalNow}
            onDisconnect={onDisconnectGcal}
            onDeleteCalEvent={onDeleteCalEvent}
          />

          <WeekTimelineGrid
            mode="student"
            referenceNow={referenceNow}
            weekOffset={filters.weekOffset}
            personalEvents={personalEvents}
            activities={activities}
            drlGroups={drlGroups}
            onShiftWeek={onShiftWeek}
            onSelectActivity={onOpenQuickView}
          />

          <div className="bento-lower-grid">
            <ActivityFeedSection
              activities={activities}
              filteredActivities={filteredActivities}
              drlGroups={drlGroups}
              filters={filters}
              topics={topics}
              semesters={semesters}
              units={units}
              drsStatuses={drsStatuses}
              statusCounts={statusCounts}
              referenceNow={referenceNow}
              onChangeTopic={onChangeTopic}
              onChangeDrlGroup={onChangeDrlGroup}
              onChangeStatusTab={onChangeStatusTab}
              onChangeSearch={onChangeSearch}
              onChangeSemester={onChangeSemester}
              onChangeUnit={onChangeUnit}
              onChangeDrsStatus={onChangeDrsStatus}
              onToggleGreenCampus={onToggleGreenCampus}
              onChangeViewMode={onChangeViewMode}
              onResetFilters={onResetFilters}
              onOpenQuickView={onOpenQuickView}
              onCommit={onCommitActivity}
              onSkip={onSkipActivity}
              onRestore={onRestoreActivity}
              onRegister={onRegisterActivity}
            />

            <DrlProgressPanel
              drlGroups={drlGroups}
              totalScore={totalDrlScore}
              includeCompletedDrl={filters.includeCompletedDrl}
              onToggleIncludeCompleted={onToggleIncludeCompleted}
              onStepScore={onStepDrlScore}
              onCapScore={onCapDrlScore}
            />

            <MascotAssistantCard
              mascotSrc="/mascots/dino-teal-wave.png"
              onFilterMissingDrl={onQuickFilterMissingDrl}
              onViewSkipped={onQuickViewSkipped}
              onOpenDrs={onQuickOpenDrs}
              onOpenCalendar={onQuickOpenCal}
            />
          </div>
        </div>
      </div>
    </section>
  );
};
