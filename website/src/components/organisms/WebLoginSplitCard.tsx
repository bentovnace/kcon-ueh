import React from 'react';
import { BTC_DEPARTMENTS } from '../../data/seed';
import type { AuthState } from '../../types/kcon';
import { Icon, Select } from '../atoms';
import { RoleUnderlineTabs } from '../molecules';

export interface WebLoginSplitCardProps {
  auth: AuthState;
  roleTab: 'student' | 'btc';
  selectedDept: string;
  loading?: boolean;
  onChangeRoleTab: (role: 'student' | 'btc') => void;
  onChangeDept: (dept: string) => void;
  onLoginStudent: () => void;
  onLoginBtc: () => void;
  onLogout: () => void;
  onGoPortal: (role: 'student' | 'btc') => void;
}

const GoogleGIcon: React.FC = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M12 10.2v3.9h5.5c-.24 1.25-.96 2.3-2.04 3.01l3.3 2.56c1.93-1.78 3.04-4.4 3.04-7.51 0-.72-.06-1.42-.19-2.09H12z"
    />
    <path
      fill="#34A853"
      d="M12 21.5c2.75 0 5.06-.91 6.75-2.46l-3.3-2.56c-.91.61-2.08.98-3.45.98-2.65 0-4.9-1.79-5.7-4.2H2.89v2.64C4.57 19.23 8.01 21.5 12 21.5z"
    />
    <path
      fill="#4A90E2"
      d="M6.3 13.26A5.64 5.64 0 0 1 6 11.5c0-.61.11-1.2.3-1.76V7.1H2.89A9.49 9.49 0 0 0 1.9 11.5c0 1.53.37 2.98.99 4.4l3.41-2.64z"
    />
    <path
      fill="#FBBC05"
      d="M12 6.04c1.5 0 2.84.52 3.9 1.53l2.92-2.92C17.05 2.99 14.75 2 12 2 8.01 2 4.57 4.27 2.89 7.1l3.41 2.64c.8-2.41 3.05-3.7 5.7-3.7z"
    />
  </svg>
);

export const WebLoginSplitCard: React.FC<WebLoginSplitCardProps> = ({
  auth,
  roleTab,
  selectedDept,
  loading = false,
  onChangeRoleTab,
  onChangeDept,
  onLoginStudent,
  onLoginBtc,
  onLogout,
  onGoPortal,
}) => (
  <div className="login-surface-col">
    <div className="login-web-split">
      <div className="web-auth-col">
        <div className="web-auth-brand">
          <span className="web-auth-mark">K</span>
          <span>KCON</span>
          <span className="web-auth-brand-sep">/ UEH</span>
        </div>

        <div className="web-auth-body">
          {auth.isSignedIn ? (
            <>
              <h2 className="web-auth-title">
                {auth.role === 'btc' ? auth.btcDepartment : auth.userName}
              </h2>
              <p className="web-auth-sub">
                {auth.role === 'btc' ? 'Quản trị viên Ban tổ chức UEH' : auth.userEmail}
              </p>

              <div className="login-session-box">
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Vai trò</span>
                  <strong>
                    {auth.role === 'btc' ? 'Ban tổ chức' : `Sinh viên · ${auth.studentId}`}
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Lịch</span>
                  <strong
                    style={{
                      color: auth.connected ? 'var(--drl-completed)' : 'var(--brand)',
                    }}
                  >
                    {auth.connected ? 'Google Cal Live' : 'Google Calendar'}
                  </strong>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 8 }}>
                <button
                  type="button"
                  className="ueh-google-btn"
                  style={{ height: 42, fontSize: '12.5px' }}
                  onClick={() => onGoPortal(auth.role)}
                >
                  <Icon name="monitor" size={14} />
                  <span>{auth.role === 'btc' ? 'Mở cổng BTC' : 'Mở Website Sinh viên'}</span>
                </button>
              </div>

              <button
                type="button"
                className="login-ghost-btn"
                style={{ justifyContent: 'center', color: 'var(--urgency-hot)' }}
                onClick={onLogout}
              >
                <Icon name="logOut" size={13} /> Đăng xuất
              </button>
            </>
          ) : (
            <>
              <h2 className="web-auth-title">Đăng nhập KCON</h2>
              <p className="web-auth-sub">
                Dùng email trường UEH để đồng bộ lịch trống và hoạt động Khoa.
              </p>

              <RoleUnderlineTabs activeRole={roleTab} onChange={onChangeRoleTab} />

              {roleTab === 'student' ? (
                <button
                  type="button"
                  className="ueh-google-btn"
                  onClick={onLoginStudent}
                  disabled={loading}
                >
                  <span className="google-icon-pill">
                    <GoogleGIcon />
                  </span>
                  <span>Tiếp tục với email UEH</span>
                </button>
              ) : (
                <>
                  <Select
                    id="loginBtcDeptSelect"
                    style={{ height: 44, borderRadius: 12 }}
                    value={selectedDept}
                    onChange={(e) => onChangeDept(e.target.value)}
                    aria-label="Chọn Ban tổ chức KQM"
                  >
                    {BTC_DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </Select>
                  <button
                    type="button"
                    className="ueh-google-btn"
                    onClick={onLoginBtc}
                    disabled={loading}
                  >
                    <Icon name="lock" size={15} />
                    <span>Vào cổng Ban tổ chức</span>
                  </button>
                </>
              )}
            </>
          )}
        </div>

        <div className="web-auth-foot" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span>Xác thực qua Google Workspace · @st.ueh.edu.vn</span>
          <span style={{ display: 'inline-flex', gap: 10 }}>
            <a href="/privacy.html" style={{ color: 'inherit', textDecoration: 'underline', opacity: 0.85 }}>Bảo mật</a>
            <a href="/terms.html" style={{ color: 'inherit', textDecoration: 'underline', opacity: 0.85 }}>Điều khoản</a>
          </span>
        </div>
      </div>

      <div className="web-art-col">
        <div className="web-art-frame">
          <img className="web-art-bg" src="/mascots/login-web-art.png" alt="KCON UEH" />
          <div className="web-art-caption">
            <h3>
              Chớp một Glance,
              <br />
              Chốt từng Chance.
            </h3>
            <p>Lịch học, sự kiện Khoa và điểm rèn luyện UEH — gọn trong một nơi.</p>
          </div>
        </div>
      </div>
    </div>
  </div>
);
