import React from 'react';

export interface StatusDotProps {
  color?: string;
  size?: number;
  className?: string;
}

export const StatusDot: React.FC<StatusDotProps> = ({
  color = 'currentColor',
  size = 6,
  className = '',
}) => (
  <span
    className={className}
    style={{
      width: size,
      height: size,
      borderRadius: '50%',
      background: color,
      display: 'inline-block',
      flexShrink: 0,
    }}
    aria-hidden="true"
  />
);
