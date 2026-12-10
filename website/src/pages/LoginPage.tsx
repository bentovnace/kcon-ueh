import React, { useState } from 'react';
import { LoginTemplate } from '../components/templates';
import { BTC_DEPARTMENTS } from '../data/seed';
import { useKconStore } from '../store';

export const LoginPage: React.FC = () => {
  const { snapshot, loginUeh, loginBtc, logout, switchTab } = useKconStore();
  const [roleTab, setRoleTab] = useState<'student' | 'btc'>('student');
  const [selectedDept, setSelectedDept] = useState<string>(
    snapshot.auth.btcDepartment || BTC_DEPARTMENTS[0]
  );
  const [loading, setLoading] = useState(false);

  const handleStudentLogin = async () => {
    setLoading(true);
    try {
      await loginUeh();
    } finally {
      setLoading(false);
    }
  };

  const handleBtcLogin = async () => {
    setLoading(true);
    try {
      await loginBtc(selectedDept);
    } finally {
      setLoading(false);
    }
  };

  return (
    <LoginTemplate
      auth={snapshot.auth}
      roleTab={roleTab}
      selectedDept={selectedDept}
      loading={loading}
      onChangeRoleTab={setRoleTab}
      onChangeDept={setSelectedDept}
      onLoginStudent={() => void handleStudentLogin()}
      onLoginBtc={() => void handleBtcLogin()}
      onLogout={() => void logout()}
      onGoPortal={(role) => switchTab(role === 'btc' ? 'tab-web-admin' : 'tab-web-student')}
    />
  );
};
