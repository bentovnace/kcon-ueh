import React from 'react';

export interface ScheduleSlotItemProps {
  variant: 'personal' | 'kcon' | 'saved' | 'conflict';
  headerText: string;
  title: string;
  footerText?: string;
  footerMuted?: boolean;
  onClick?: () => void;
  tooltip?: string;
}

export const ScheduleSlotItem: React.FC<ScheduleSlotItemProps> = ({
  variant,
  headerText,
  title,
  footerText,
  footerMuted = false,
  onClick,
  tooltip,
}) => {
  const cls =
    variant === 'personal'
      ? 'bento-tl-chip'
      : variant === 'conflict'
        ? 'bento-tl-chip is-conflict'
        : variant === 'saved'
          ? 'bento-tl-chip is-saved'
          : 'bento-tl-chip is-kcon';

  return (
    <div className={cls} onClick={onClick} title={tooltip}>
      <b>{headerText}</b>
      <br />
      <span>{title}</span>
      {footerText && (
        <div
          style={{
            marginTop: footerMuted ? 2 : 3,
            fontWeight: 700,
            fontSize: '10px',
            opacity: footerMuted ? 1 : 0.85,
            color: footerMuted ? 'var(--text-secondary)' : undefined,
          }}
        >
          {footerText}
        </div>
      )}
    </div>
  );
};
