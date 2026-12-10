import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Lỗi không xác định',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '70vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
          }}
        >
          <div
            className="bento-card"
            style={{ maxWidth: 440, width: '100%', textAlign: 'center', padding: 28 }}
          >
            <div
              className="studio-logo"
              style={{ margin: '0 auto 14px', width: 42, height: 42, fontSize: 18 }}
            >
              K
            </div>
            <h2 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 800 }}>
              Không thể hiển thị giao diện KCON
            </h2>
            <p
              style={{
                margin: '0 0 18px',
                fontSize: 13,
                color: 'var(--text-secondary)',
                lineHeight: 1.5,
              }}
            >
              Hệ thống vừa gặp sự cố tạm thời ({this.state.message}). Bạn có thể thử khôi phục lại
              phiên làm việc ngay bên dưới.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="kcon-btn primary"
                onClick={() => this.setState({ hasError: false, message: '' })}
              >
                Thử khôi phục
              </button>
              <button
                type="button"
                className="kcon-btn"
                onClick={() => window.location.reload()}
              >
                Tải lại trang
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
