import React from 'react';

export interface PillProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  asSpan?: boolean;
}

export const Pill: React.FC<PillProps> = ({
  active = false,
  asSpan = false,
  className = '',
  children,
  ...rest
}) => {
  const cls = `f-chip${active ? ' active' : ''}${className ? ` ${className}` : ''}`;
  if (asSpan) {
    return (
      <span className={cls} style={{ cursor: 'default', ...(rest.style || {}) }}>
        {children}
      </span>
    );
  }
  return (
    <button type="button" className={cls} {...rest}>
      {children}
    </button>
  );
};
