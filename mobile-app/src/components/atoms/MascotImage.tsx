import React from 'react';
import { Image, ImageResizeMode, ImageStyle, StyleProp } from 'react-native';

export type MascotAssetName =
  | 'dino-celebrate'
  | 'dino-flex'
  | 'dino-fomo'
  | 'dino-lavender-study'
  | 'dino-orange-trophy'
  | 'dino-teal-wave'
  | 'dino-urgent'
  | 'dino-yellow-alert'
  | 'login-app-art'
  | 'login-web-art';

export const MASCOT_ASSET_MAP: Record<MascotAssetName, number> = {
  'dino-celebrate': require('../../../assets/mascots/dino-celebrate.png'),
  'dino-flex': require('../../../assets/mascots/dino-flex.png'),
  'dino-fomo': require('../../../assets/mascots/dino-fomo.png'),
  'dino-lavender-study': require('../../../assets/mascots/dino-lavender-study.png'),
  'dino-orange-trophy': require('../../../assets/mascots/dino-orange-trophy.png'),
  'dino-teal-wave': require('../../../assets/mascots/dino-teal-wave.png'),
  'dino-urgent': require('../../../assets/mascots/dino-urgent.png'),
  'dino-yellow-alert': require('../../../assets/mascots/dino-yellow-alert.png'),
  'login-app-art': require('../../../assets/mascots/login-app-art.png'),
  'login-web-art': require('../../../assets/mascots/login-web-art.png'),
};

export function normalizeMascotName(raw?: string): MascotAssetName {
  if (!raw) return 'dino-orange-trophy';
  const cleaned = raw
    .replace(/^.*\/mascots\//, '')
    .replace(/\.png$/i, '') as MascotAssetName;
  if (cleaned in MASCOT_ASSET_MAP) return cleaned;
  return 'dino-orange-trophy';
}

export interface MascotImageProps {
  name: MascotAssetName | string;
  size?: number;
  resizeMode?: ImageResizeMode;
  style?: StyleProp<ImageStyle>;
  accessibilityLabel?: string;
}

export function MascotImage({
  name,
  size,
  resizeMode = 'contain',
  style,
  accessibilityLabel = 'Mascot KCON',
}: MascotImageProps) {
  const key = normalizeMascotName(name);
  const sizeStyle: ImageStyle | undefined = size ? { width: size, height: size } : undefined;

  return (
    <Image
      source={MASCOT_ASSET_MAP[key]}
      resizeMode={resizeMode}
      accessibilityLabel={accessibilityLabel}
      style={[sizeStyle, style]}
    />
  );
}
