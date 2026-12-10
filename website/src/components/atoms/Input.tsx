import React from 'react';

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', ...rest }, ref) => (
    <input ref={ref} className={`kcon-input${className ? ` ${className}` : ''}`} {...rest} />
  )
);

Input.displayName = 'Input';
