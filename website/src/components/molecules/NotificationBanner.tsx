import React from 'react';
import type { KconNotification } from '../../types/kcon';

export interface NotificationBannerProps {
  notification: KconNotification | null;
  onAction: (notifId: string, choice: 'yes' | 'no') => void;
  onDismiss: () => void;
}

export const NotificationBanner: React.FC<NotificationBannerProps> = ({
  notification,
  onAction,
  onDismiss,
}) => {
  if (!notification) return null;

  return (
    <div className="push-banner show" role="status" aria-live="polite">
      <div className="notif-ic">
        <img src={notification.dino || '/mascots/dino-yellow-alert.png'} alt="KCON" />
      </div>
      <div className="notif-body">
        <div className="notif-meta">
          <span>{notification.meta}</span>
          <button
            type="button"
            className="push-banner-close"
            onClick={onDismiss}
            title="Đóng"
            aria-label="Đóng thông báo"
          >
            ✕
          </button>
        </div>
        <div className="notif-title">{notification.title}</div>
        <div className="notif-desc">{notification.desc}</div>
        <div className="notif-acts">
          <button
            type="button"
            className="n-btn yes"
            onClick={() => onAction(notification.id, 'yes')}
          >
            {notification.yesLabel}
          </button>
          <button
            type="button"
            className="n-btn no"
            onClick={() => onAction(notification.id, 'no')}
          >
            {notification.noLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
