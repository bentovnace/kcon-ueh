import React from 'react';

export interface AvatarProps {
  src?: string;
  alt?: string;
  letter?: string;
  size?: number;
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({
  src,
  alt = 'KCON',
  letter = 'K',
  size = 34,
  className = '',
}) => {
  if (src) {
    return (
      <img
        src={src}
        alt={alt}
        width={size}
        height={size}
        className={className}
        style={{ width: size, height: size, objectFit: 'contain' }}
      />
    );
  }
  return (
    <span className={`studio-logo ${className}`.trim()} style={{ width: size, height: size }}>
      {letter}
    </span>
  );
};
