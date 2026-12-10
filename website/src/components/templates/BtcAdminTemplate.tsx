import React from 'react';
import type {
  AdminFormDraft,
  DrlGroup,
  KconActivity,
  KconCalendarEvent,
  PersonalEvent,
} from '../../types/kcon';
import { Button, Icon } from '../atoms';
import {
  AdminActivityForm,
  AdminActivityTable,
  AdminStatsPanel,
  WeekTimelineGrid,
} from '../organisms';

export type AdminSubNav = 'overview' | 'manage' | 'stats' | 'create';

export interface BtcAdminTemplateProps {
  subNav: AdminSubNav;
  referenceNow: Date;
  weekOffset: number;
  personalEvents: PersonalEvent[];
  activities: KconActivity[];
  drlGroups: DrlGroup[];
  kconCalendarEvents: KconCalendarEvent[];
  draft: AdminFormDraft;
  editingActivityId: string | null;
  formError: string | null;
  titleInputRef?: React.RefObject<HTMLInputElement | null>;
  onAdminNav: (sub: AdminSubNav) => void;
  onShiftWeek: (delta: number) => void;
  onChangeField: (field: keyof AdminFormDraft, value: string) => void;
  onFillSample: () => void;
  onCancelEdit: () => void;
  onSubmitForm: (e: React.FormEvent) => void;
  onEditActivity: (id: string) => void;
  onPushDeadline: (id: string) => void;
}

export const BtcAdminTemplate: React.FC<BtcAdminTemplateProps> = ({
  subNav,
  referenceNow,
  weekOffset,
  personalEvents,
  activities,
  drlGroups,
  kconCalendarEvents,
  draft,
  editingActivityId,
  formError,
  titleInputRef,
  onAdminNav,
  onShiftWeek,
  onChangeField,
  onFillSample,
  onCancelEdit,
  onSubmitForm,
  onEditActivity,
  onPushDeadline,
}) => (
  <section id="tab-web-admin" aria-label="Cổng BTC Admin KCON">
    <div className="bento-shell">
      <aside className="bento-rail" aria-label="Điều hướng BTC Admin">
        <button
          type="button"
          className={`rail-btn${subNav === 'overview' ? ' active' : ''}`}
          onClick={() => onAdminNav('overview')}
          title="Tổng quan BTC"
        >
          <Icon name="shield" size={18} />
        </button>
        <button
          type="button"
          className={`rail-btn${subNav === 'manage' ? ' active' : ''}`}
          onClick={() => onAdminNav('manage')}
          title="Quản lý hoạt động"
        >
          <Icon name="list" size={18} />
        </button>
        <button
          type="button"
          className={`rail-btn${subNav === 'stats' ? ' active' : ''}`}
          onClick={() => onAdminNav('stats')}
          title="Thống kê tương tác"
        >
          <Icon name="barChart" size={18} />
        </button>
        <button
          type="button"
          className={`rail-btn${subNav === 'create' ? ' active' : ''}`}
          onClick={() => onAdminNav('create')}
          title="Tạo hoạt động mới"
        >
          <Icon name="plus" size={18} />
        </button>
      </aside>

      <div className="bento-main">
        <div className="bento-topbar">
          <div className="bento-subnav">
            <Button
              variant={subNav === 'overview' ? 'pill-active' : 'pill'}
              onClick={() => onAdminNav('overview')}
            >
              Tổng quan BTC
            </Button>
            <Button
              variant={subNav === 'manage' ? 'pill-active' : 'pill'}
              onClick={() => onAdminNav('manage')}
            >
              Quản lý hoạt động
            </Button>
            <Button
              variant={subNav === 'stats' ? 'pill-active' : 'pill'}
              onClick={() => onAdminNav('stats')}
            >
              Thống kê tương tác
            </Button>
          </div>
          <Button variant="primary" onClick={() => onAdminNav('create')}>
            <Icon name="plus" size={14} /> Tạo hoạt động mới
          </Button>
        </div>

        <WeekTimelineGrid
          mode="admin"
          referenceNow={referenceNow}
          weekOffset={weekOffset}
          personalEvents={personalEvents}
          activities={activities}
          drlGroups={drlGroups}
          onShiftWeek={onShiftWeek}
          onSelectActivity={onEditActivity}
        />

        <AdminStatsPanel
          activities={activities}
          drlGroups={drlGroups}
          kconCalendarEvents={kconCalendarEvents}
        />

        <div className="admin-split-grid">
          <AdminActivityForm
            draft={draft}
            drlGroups={drlGroups}
            isEditMode={Boolean(editingActivityId)}
            error={formError}
            titleInputRef={titleInputRef}
            onChangeField={onChangeField}
            onFillSample={onFillSample}
            onCancelEdit={onCancelEdit}
            onSubmit={onSubmitForm}
          />

          <AdminActivityTable
            activities={activities}
            drlGroups={drlGroups}
            editingActivityId={editingActivityId}
            onEdit={onEditActivity}
            onPushDeadline={onPushDeadline}
          />
        </div>
      </div>
    </div>
  </section>
);
