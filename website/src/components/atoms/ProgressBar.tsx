import React from 'react';

export interface ProgressBarProps {
  value: number;
  max: number;
  done?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max,
  done = false,
  className = '',
  style,
}) => {
  const pct = max > 0 ? Math.max(0, Math.min(100, Math.round((value / max) * 100))) : 0;
  return (
    <div className={`drl-bar-track ${className}`.trim()} style={style}>
      <div className={`drl-bar-fill${done ? ' done' : ''}`} style={{ width: `${pct}%` }} />
    </div>
  );
};
