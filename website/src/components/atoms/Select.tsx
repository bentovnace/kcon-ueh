import React from 'react';

export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

export const Select: React.FC<SelectProps> = ({ className = '', children, ...rest }) => (
  <select className={`kcon-input${className ? ` ${className}` : ''}`} {...rest}>
    {children}
  </select>
);
