import React from 'react';
import { THEME_LIST } from '../../design-system/tokens';
import type { AppTopTab, AuthState, KconTheme } from '../../types/kcon';
import { Avatar, Badge, Icon } from '../atoms';

export interface StudioHeaderProps {
  activeTab: AppTopTab;
  onSwitchTab: (tab: AppTopTab) => void;
  activeTheme: KconTheme;
  onSetTheme: (theme: KconTheme) => void;
  auth: AuthState;
  activitiesCount: number;
  onLogout: () => void;
}

export const StudioHeader: React.FC<StudioHeaderProps> = ({
  activeTab,
  onSwitchTab,
  activeTheme,
  onSetTheme,
  auth,
  activitiesCount,
  onLogout,
}) => {
  const sessionLabel = auth.role === 'btc'
    ? `BTC · ${auth.btcDepartment || 'Đoàn - Hội KQM'}`
    : `${auth.userName}${auth.userEmail ? ` · ${auth.userEmail}` : ''}`;

  return (
    <header className="studio-header">
      <div className="studio-brand">
        <Avatar letter="K" size={34} />
        <div className="studio-brand-text">
          <h1>KCON · KQM UEH</h1>
          <span>Sinh viên · Ban tổ chức</span>
        </div>
      </div>

      <nav className="app-nav-tabs" aria-label="Phân hệ KCON">
        <button
          type="button"
          className={`app-nav-tab${activeTab === 'tab-login' ? ' active' : ''}`}
          onClick={() => onSwitchTab('tab-login')}
        >
          <Icon name="logIn" size={14} />
          Đăng nhập
        </button>
        <button
          type="button"
          className={`app-nav-tab${activeTab === 'tab-web-student' ? ' active' : ''}`}
          onClick={() => onSwitchTab('tab-web-student')}
        >
          <Icon name="monitor" size={14} />
          Website Sinh viên
        </button>
        <button
          type="button"
          className={`app-nav-tab${activeTab === 'tab-web-admin' ? ' active' : ''}`}
          onClick={() => onSwitchTab('tab-web-admin')}
        >
          <Icon name="shield" size={14} />
          BTC Admin
          <Badge variant="tab">{activitiesCount}</Badge>
        </button>
      </nav>

      <div className="controls">
        {auth.isSignedIn && (
          <span
            className="session-pill"
            onClick={onLogout}
            title="Nhấn để đăng xuất tài khoản hiện tại"
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onLogout();
            }}
          >
            <Icon name="user" size={12} />
            <span>{sessionLabel}</span>
            <span style={{ opacity: 0.7, marginLeft: 2 }}>· Đăng xuất</span>
          </span>
        )}
        <div className="theme-dots">
          {THEME_LIST.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`theme-dot-btn pill-btn${activeTheme === t.id ? ' active' : ''}`}
              onClick={() => onSetTheme(t.id)}
            >
              <span className="swatch" style={{ background: t.swatch }} />
              {t.label}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
};
