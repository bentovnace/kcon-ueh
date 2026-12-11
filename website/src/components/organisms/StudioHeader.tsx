import React from 'react';
import type { AppTopTab, AuthState } from '../../types/kcon';
import { Avatar, Badge, Icon } from '../atoms';

export interface StudioHeaderProps {
  activeTab: AppTopTab;
  onSwitchTab: (tab: AppTopTab) => void;
  auth: AuthState;
  activitiesCount: number;
  onLogout: () => void;
}

export const StudioHeader: React.FC<StudioHeaderProps> = ({
  activeTab,
  onSwitchTab,
  auth,
  activitiesCount,
  onLogout,
}) => {
  const shortAccount =
    auth.role === 'btc'
      ? auth.btcDepartment || 'BTC KQM'
      : auth.userName || auth.userEmail;

  return (
    <header className="studio-header">
      <div className="studio-brand">
        <Avatar letter="K" size={32} />
        <div className="studio-brand-text">
          <h1>KCON · UEH</h1>
          <span>Cổng Cơ hội &amp; ĐRL</span>
        </div>
      </div>

      <nav className="app-nav-tabs" aria-label="Phân hệ KCON">
        {!auth.isSignedIn && (
          <button
            type="button"
            className={`app-nav-tab${activeTab === 'tab-login' ? ' active' : ''}`}
            onClick={() => onSwitchTab('tab-login')}
          >
            <Icon name="logIn" size={14} />
            Đăng nhập
          </button>
        )}
        <button
          type="button"
          className={`app-nav-tab${activeTab === 'tab-web-student' ? ' active' : ''}`}
          onClick={() => onSwitchTab('tab-web-student')}
        >
          <Icon name="monitor" size={14} />
          Sinh viên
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
        {auth.isSignedIn ? (
          <div className="header-user-cluster">
            <span className="header-user-name" title={auth.userEmail || shortAccount}>
              <Icon name="user" size={12} />
              <span>{shortAccount}</span>
            </span>
            <button
              type="button"
              className="header-logout-btn"
              onClick={onLogout}
              title="Đăng xuất khỏi KCON"
            >
              <Icon name="logOut" size={12} />
              <span>Đăng xuất</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="pill-btn"
            onClick={() => onSwitchTab('tab-login')}
          >
            <Icon name="logIn" size={12} /> Đăng nhập .edu
          </button>
        )}
      </div>
    </header>
  );
};
