import React from 'react';
import { View, ViewStyle } from 'react-native';

export interface StatusDotProps {
  color: string;
  size?: number;
  style?: ViewStyle;
}

export function StatusDot({ color, size = 6, style }: StatusDotProps) {
  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
}
