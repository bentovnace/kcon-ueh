import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { PRIMITIVES, THEMES } from '../../theme/tokens';
import { useKconStore } from '../../store/kconStore';

export type PillButtonVariant =
  | 'default'
  | 'primary'
  | 'soft'
  | 'success'
  | 'active'
  | 'heroPrimary'
  | 'heroGhost'
  | 'dark';

export interface PillButtonProps {
  label: string;
  onPress?: () => void;
  variant?: PillButtonVariant;
  icon?: React.ReactNode;
  compact?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  accessibilityLabel?: string;
  testID?: string;
}

export function PillButton({
  label,
  onPress,
  variant = 'default',
  icon,
  compact = false,
  style,
  textStyle,
  accessibilityLabel,
  testID,
}: PillButtonProps) {
  const themeId = useKconStore((s) => s.ui.theme);
  const tokens = THEMES[themeId];

  let bg = tokens.surfaceCard;
  let border = tokens.line;
  let color = tokens.textPrimary;

  switch (variant) {
    case 'primary':
      bg = tokens.brand;
      border = tokens.brand;
      color = tokens.textOnBrand;
      break;
    case 'soft':
      bg = tokens.brandSoft;
      border = 'transparent';
      color = tokens.brand;
      break;
    case 'success':
      bg = tokens.drlCompletedSoft;
      border = 'transparent';
      color = tokens.drlCompleted;
      break;
    case 'active':
      bg = tokens.textPrimary;
      border = tokens.textPrimary;
      color = tokens.surfaceCard;
      break;
    case 'heroPrimary':
      bg = '#ffffff';
      border = '#ffffff';
      color = tokens.brand;
      break;
    case 'heroGhost':
      bg = 'rgba(255, 255, 255, 0.2)';
      border = 'rgba(255, 255, 255, 0.34)';
      color = '#ffffff';
      break;
    case 'dark':
      bg = tokens.isDark ? '#ffffff' : '#17181c';
      border = 'transparent';
      color = tokens.isDark ? '#111318' : '#ffffff';
      break;
    default:
      break;
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      testID={testID}
      style={({ pressed }) => [
        styles.btn,
        compact ? styles.compact : styles.regular,
        {
          backgroundColor: bg,
          borderColor: border,
          opacity: pressed ? 0.84 : 1,
        },
        style,
      ]}
    >
      {icon ? <View style={styles.iconWrap}>{icon}</View> : null}
      <Text
        numberOfLines={1}
        style={[
          styles.label,
          compact && styles.compactLabel,
          { color },
          textStyle,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    borderWidth: 1,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  regular: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  compact: {
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: PRIMITIVES.fonts.viSemiBold,
    fontSize: 12,
  },
  compactLabel: {
    fontSize: 10.5,
  },
});
