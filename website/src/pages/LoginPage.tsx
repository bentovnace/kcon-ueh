import React, { useState } from 'react';
import { Button, Icon, Input } from '../components/atoms';
import { LoginTemplate } from '../components/templates';
import { BTC_DEPARTMENTS } from '../data/seed';
import { useKconStore } from '../store';

export const LoginPage: React.FC = () => {
  const {
    snapshot,
    effectiveGoogleClientId,
    clientId,
    loginUeh,
    loginBtc,
    logout,
    switchTab,
    showToast,
  } = useKconStore();

  const [roleTab, setRoleTab] = useState<'student' | 'btc'>('student');
  const [selectedDept, setSelectedDept] = useState<string>(
    snapshot.auth.btcDepartment || BTC_DEPARTMENTS[0]
  );
  const [loading, setLoading] = useState(false);

  const [setupModalOpen, setSetupModalOpen] = useState(false);
  const [oauthClientInput, setOauthClientInput] = useState(
    effectiveGoogleClientId || clientId || ''
  );
  const [showEmailFallback, setShowEmailFallback] = useState(false);
  const [eduEmailInput, setEduEmailInput] = useState('');
  const [eduNameInput, setEduNameInput] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';

  const handleStudentLogin = async () => {
    setLoading(true);
    setModalError(null);
    try {
      const res = await loginUeh();
      if (res.status === 'needs_oauth_setup') {
        setOauthClientInput(effectiveGoogleClientId || clientId || '');
        setSetupModalOpen(true);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể kết nối Google OAuth.';
      setModalError(msg);
      setSetupModalOpen(true);
    } finally {
      setLoading(false);
    }
  };

  const handleOAuthModalConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    const cid = oauthClientInput.trim();
    if (!cid) {
      setModalError('Vui lòng dán Google OAuth Client ID (*.apps.googleusercontent.com).');
      return;
    }
    setLoading(true);
    setModalError(null);
    try {
      await loginUeh({ clientIdOverride: cid });
      setSetupModalOpen(false);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Đăng nhập Google OAuth thất bại.');
    } finally {
      setLoading(false);
    }
  };

  const handleEduEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = eduEmailInput.trim().toLowerCase();
    if (!cleanEmail) {
      setModalError('Vui lòng nhập email UEH của bạn (@st.ueh.edu.vn).');
      return;
    }
    setLoading(true);
    setModalError(null);
    try {
      await loginUeh({
        email: cleanEmail,
        userName: eduNameInput.trim() || undefined,
      });
      setSetupModalOpen(false);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Email không hợp lệ.');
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

  const handleCopyOrigin = () => {
    if (!currentOrigin || typeof navigator === 'undefined' || !navigator.clipboard) return;
    void navigator.clipboard.writeText(currentOrigin).then(() => {
      showToast(`Đã sao chép Origin: ${currentOrigin}`);
    });
  };

  return (
    <>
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

      {setupModalOpen && (
        <div
          className="oauth-setup-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Kết nối Google OAuth & Google Calendar UEH"
          onClick={() => setSetupModalOpen(false)}
        >
          <div className="oauth-setup-modal" onClick={(e) => e.stopPropagation()}>
            <div className="oauth-setup-head">
              <div>
                <h3>Đăng nhập Google UEH &amp; Google Calendar</h3>
                <p>
                  Xác thực 1 chạm bằng tài khoản <code>@st.ueh.edu.vn</code> và tự động đồng bộ
                  Google Calendar.
                </p>
              </div>
              <button
                type="button"
                className="push-banner-close"
                onClick={() => setSetupModalOpen(false)}
                aria-label="Đóng"
              >
                ✕
              </button>
            </div>

            {modalError && (
              <div className="gcal-diag" style={{ marginBottom: 12 }}>
                <Icon name="alert" size={14} /> {modalError}
              </div>
            )}

            <form onSubmit={(e) => void handleOAuthModalConnect(e)} className="oauth-setup-form">
              <label className="oauth-setup-label" htmlFor="oauthClientIdInput">
                Google OAuth Client ID (Web application)
              </label>
              <Input
                id="oauthClientIdInput"
                type="text"
                value={oauthClientInput}
                onChange={(e) => setOauthClientInput(e.target.value)}
                placeholder="1234567890-xxxx.apps.googleusercontent.com"
              />
              {currentOrigin && (
                <div className="oauth-origin-hint">
                  <span>
                    Authorized JS Origin: <code>{currentOrigin}</code>
                  </span>
                  <button type="button" className="step-mini" onClick={handleCopyOrigin}>
                    Sao chép
                  </button>
                </div>
              )}

              <Button variant="primary" type="submit" disabled={loading} style={{ width: '100%' }}>
                <Icon name="link" size={14} />
                <span>{loading ? 'Đang mở Google OAuth...' : 'Kết nối Google OAuth & Calendar'}</span>
              </Button>
            </form>

            <div className="oauth-fallback-divider">
              <button
                type="button"
                className="login-ghost-btn"
                onClick={() => setShowEmailFallback((v) => !v)}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <Icon name={showEmailFallback ? 'chevronDown' : 'chevronRight'} size={13} />
                <span>Hoặc nhập trực tiếp email @st.ueh.edu.vn (chưa dùng OAuth)</span>
              </button>
            </div>

            {showEmailFallback && (
              <form
                onSubmit={(e) => void handleEduEmailLogin(e)}
                className="oauth-setup-form"
                style={{ marginTop: 10 }}
              >
                <Input
                  id="eduEmailFallbackInput"
                  type="email"
                  value={eduEmailInput}
                  onChange={(e) => setEduEmailInput(e.target.value)}
                  placeholder="mssv@st.ueh.edu.vn"
                  aria-label="Email UEH của bạn"
                />
                <Input
                  id="eduNameFallbackInput"
                  type="text"
                  value={eduNameInput}
                  onChange={(e) => setEduNameInput(e.target.value)}
                  placeholder="Họ và tên (tùy chọn)"
                  aria-label="Họ và tên"
                />
                <Button variant="soft" type="submit" disabled={loading} style={{ width: '100%' }}>
                  <span>Tiếp tục với email UEH này</span>
                </Button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
};
