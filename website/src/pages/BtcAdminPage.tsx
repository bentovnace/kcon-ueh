import React, { useRef, useState } from 'react';
import { BtcAdminTemplate, type AdminSubNav } from '../components/templates';
import { useKconStore } from '../store';
import { createEmptyAdminDraft, createSampleAdminDraft, validateAdminDraft } from '../utils/validation';

export const BtcAdminPage: React.FC = () => {
  const {
    snapshot,
    filters,
    referenceNow,
    editingActivityId,
    adminDraft,
    adminFormError,
    setFilters,
    setAdminDraftField,
    setAdminDraft,
    setAdminFormError,
    startEditActivity,
    cancelEditActivity,
    publishActivity,
    updateActivity,
    emitDeadlinePush,
    showToast,
  } = useKconStore();

  const [subNav, setSubNav] = useState<AdminSubNav>('overview');
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  const handleAdminNav = (sub: AdminSubNav) => {
    setSubNav(sub);
    if (sub === 'create') {
      cancelEditActivity();
      setAdminDraft(createEmptyAdminDraft(snapshot.referenceNow));
      window.setTimeout(() => {
        document
          .getElementById('adminFormCard')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        titleInputRef.current?.focus();
      }, 40);
    } else if (sub === 'manage') {
      document
        .getElementById('adminActivityList')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (sub === 'stats') {
      document
        .getElementById('adminStatsPanel')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      document
        .getElementById('tab-web-admin')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleEdit = (id: string) => {
    startEditActivity(id);
    window.setTimeout(() => {
      document
        .getElementById('adminFormCard')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      titleInputRef.current?.focus();
    }, 40);
  };

  const handleFillSample = () => {
    setAdminFormError(null);
    setAdminDraft(createSampleAdminDraft(snapshot.referenceNow));
    showToast('✨ Đã điền sẵn dữ liệu mẫu 100% trường KQM');
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateAdminDraft(adminDraft);
    if (!check.ok) {
      setAdminFormError(check.error);
      showToast(`⚠ ${check.error}`);
      window.setTimeout(() => {
        document
          .getElementById('adminFormError')
          ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 30);
      return;
    }

    setAdminFormError(null);
    if (editingActivityId) {
      void updateActivity(editingActivityId, check.payload);
    } else {
      void publishActivity(check.payload);
    }
  };

  return (
    <BtcAdminTemplate
      subNav={subNav}
      referenceNow={referenceNow}
      weekOffset={filters.weekOffset}
      personalEvents={snapshot.personalEvents}
      activities={snapshot.activities}
      drlGroups={snapshot.drlGroups}
      kconCalendarEvents={snapshot.kconCalendarEvents}
      draft={adminDraft}
      editingActivityId={editingActivityId}
      formError={adminFormError}
      titleInputRef={titleInputRef}
      onAdminNav={handleAdminNav}
      onShiftWeek={(delta) =>
        setFilters((prev) => ({
          ...prev,
          weekOffset: delta === 0 ? 0 : prev.weekOffset + delta,
        }))
      }
      onChangeField={setAdminDraftField}
      onFillSample={handleFillSample}
      onCancelEdit={cancelEditActivity}
      onSubmitForm={handleSubmitForm}
      onEditActivity={handleEdit}
      onPushDeadline={(id) => void emitDeadlinePush(id)}
    />
  );
};
