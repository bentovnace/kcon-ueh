import React from 'react';

export type BadgeVariant = 'brand' | 'free' | 'conflict' | 'done-drl' | 'soft' | 'time' | 'tab' | 'drl' | 'drl-done';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'brand',
  className = '',
  children,
  ...rest
}) => {
  let cls = 'act-badge';
  if (variant === 'free') cls = 'act-badge free';
  else if (variant === 'conflict') cls = 'act-badge conflict';
  else if (variant === 'done-drl') cls = 'act-badge done-drl';
  else if (variant === 'soft') cls = 'soft-badge';
  else if (variant === 'time') cls = 'time-pill';
  else if (variant === 'tab') cls = 'tab-badge';
  else if (variant === 'drl') cls = 'drl-status-badge';
  else if (variant === 'drl-done') cls = 'drl-status-badge done';

  return (
    <span className={`${cls}${className ? ` ${className}` : ''}`} {...rest}>
      {children}
    </span>
  );
};
