import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Check, ExternalLink, Minus, Plus, RotateCcw } from 'lucide-react-native';
import { THEMES } from '../../theme/tokens';
import { ActivityUserStatus } from '../../types/kcon';
import { useKconStore } from '../../store/kconStore';
import { PillButton } from '../atoms';

export interface ActionButtonRowProps {
  userStatus: ActivityUserStatus;
  registeredClicked: boolean;
  isHero?: boolean;
  onSkip: () => void;
  onCommit: () => void;
  onRestore: () => void;
  onRegister: () => void;
}

export function ActionButtonRow({
  userStatus,
  registeredClicked,
  isHero = false,
  onSkip,
  onCommit,
  onRestore,
  onRegister,
}: ActionButtonRowProps) {
  const themeId = useKconStore((s) => s.ui.theme);
  const tokens = THEMES[themeId];
  const isSaved = userStatus === 'saved';
  const isSkipped = userStatus === 'skipped';

  return (
    <View style={styles.row}>
      {isSkipped ? (
        <PillButton
          label="Hoàn tác"
          onPress={onRestore}
          variant={isHero ? 'heroGhost' : 'default'}
          icon={
            <RotateCcw
              size={12}
              color={isHero ? '#ffffff' : tokens.textPrimary}
            />
          }
          style={styles.flexSmall}
        />
      ) : (
        <PillButton
          label="Bỏ qua"
          onPress={onSkip}
          variant={isHero ? 'heroGhost' : 'default'}
          icon={
            <Minus
              size={12}
              color={isHero ? '#ffffff' : tokens.textPrimary}
            />
          }
          style={styles.flexSmall}
        />
      )}

      {isSaved ? (
        <PillButton
          label="Đã chốt"
          onPress={onRestore}
          variant={isHero ? 'heroGhost' : 'success'}
          icon={
            <Check
              size={12}
              color={isHero ? '#ffffff' : tokens.drlCompleted}
            />
          }
          style={styles.flexOne}
        />
      ) : (
        <PillButton
          label="Lưu lịch"
          onPress={onCommit}
          variant={isHero ? 'heroPrimary' : 'primary'}
          icon={
            <Plus
              size={12}
              color={isHero ? tokens.brand : tokens.textOnBrand}
            />
          }
          style={styles.flexOne}
        />
      )}

      <PillButton
        label={registeredClicked ? 'Đã mở ĐK' : 'Đăng ký'}
        onPress={onRegister}
        variant={isHero ? 'heroGhost' : 'default'}
        icon={
          <ExternalLink
            size={12}
            color={isHero ? '#ffffff' : tokens.textPrimary}
          />
        }
        style={styles.flexOne}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 2,
  },
  flexSmall: {
    flex: 0.85,
  },
  flexOne: {
    flex: 1,
  },
});
