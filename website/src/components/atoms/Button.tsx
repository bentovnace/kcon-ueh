import React from 'react';

export type ButtonVariant = 'default' | 'primary' | 'soft' | 'success' | 'active' | 'ghost' | 'pill' | 'pill-active';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'default',
  className = '',
  children,
  type = 'button',
  ...rest
}) => {
  const baseClass =
    variant === 'pill'
      ? 'pill-btn'
      : variant === 'pill-active'
        ? 'pill-btn active'
        : variant === 'ghost'
          ? 'login-ghost-btn'
          : `kcon-btn${variant !== 'default' ? ` ${variant}` : ''}`;

  return (
    <button type={type} className={`${baseClass}${className ? ` ${className}` : ''}`} {...rest}>
      {children}
    </button>
  );
};
