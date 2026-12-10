import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';

export interface IconBadgeProps {
  children: React.ReactNode;
  size?: number;
  borderRadius?: number;
  backgroundColor?: string;
  borderColor?: string;
  style?: ViewStyle;
}

export function IconBadge({
  children,
  size = 34,
  borderRadius = 12,
  backgroundColor = 'rgba(255,255,255,0.72)',
  borderColor = 'rgba(255,255,255,0.85)',
  style,
}: IconBadgeProps) {
  return (
    <View
      style={[
        styles.box,
        {
          width: size,
          height: size,
          borderRadius,
          backgroundColor,
          borderColor,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
