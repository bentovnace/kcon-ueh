import React from 'react';

export interface RoleUnderlineTabsProps {
  activeRole: 'student' | 'btc';
  onChange: (role: 'student' | 'btc') => void;
}

export const RoleUnderlineTabs: React.FC<RoleUnderlineTabsProps> = ({ activeRole, onChange }) => (
  <div className="web-role-tabs" role="tablist" aria-label="Vai trò đăng nhập">
    <button
      type="button"
      role="tab"
      aria-selected={activeRole === 'student'}
      className={`web-role-tab${activeRole === 'student' ? ' active' : ''}`}
      onClick={() => onChange('student')}
    >
      Sinh viên UEH
    </button>
    <button
      type="button"
      role="tab"
      aria-selected={activeRole === 'btc'}
      className={`web-role-tab${activeRole === 'btc' ? ' active' : ''}`}
      onClick={() => onChange('btc')}
    >
      Ban tổ chức
    </button>
  </div>
);
