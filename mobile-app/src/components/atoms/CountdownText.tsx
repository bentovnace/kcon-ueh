import React from 'react';
import { StyleSheet, Text, TextStyle } from 'react-native';
import { PRIMITIVES } from '../../theme/tokens';

export interface CountdownTextProps {
  value: string;
  size?: number;
  color?: string;
  style?: TextStyle;
}

export function CountdownText({
  value,
  size = 24,
  color = '#ffffff',
  style,
}: CountdownTextProps) {
  return (
    <Text
      numberOfLines={1}
      style={[
        styles.text,
        {
          fontSize: size,
          color,
        },
        style,
      ]}
    >
      {value}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: {
    fontFamily: PRIMITIVES.fonts.numExtraBold,
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
  },
});
