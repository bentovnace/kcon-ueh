import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { PRIMITIVES, THEMES } from '../../theme/tokens';
import { MascotId } from '../../types/kcon';
import { useKconStore } from '../../store/kconStore';
import { MascotAssetName, MascotImage } from '../atoms';

export interface MascotChipProps {
  id: MascotId;
  name: string;
  assetName: MascotAssetName;
  active: boolean;
  onPress: () => void;
}

export function MascotChip({
  name,
  assetName,
  active,
  onPress,
}: MascotChipProps) {
  const themeId = useKconStore((s) => s.ui.theme);
  const tokens = THEMES[themeId];

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: active ? tokens.brandSoft : tokens.surfaceSubtle,
          borderColor: active ? tokens.brand : tokens.line,
        },
      ]}
    >
      <MascotImage name={assetName} size={22} />
      <Text
        style={[
          styles.label,
          {
            color: active ? tokens.brand : tokens.textPrimary,
            fontFamily: active
              ? PRIMITIVES.fonts.viBold
              : PRIMITIVES.fonts.viSemiBold,
          },
        ]}
      >
        {name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  label: {
    fontSize: 11.5,
  },
});
