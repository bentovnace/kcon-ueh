import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PRIMITIVES, THEMES } from '../../theme/tokens';
import { KconNotification } from '../../types/kcon';
import { useKconStore } from '../../store/kconStore';
import { MascotImage, PillButton } from '../atoms';

export interface NotificationActionCardProps {
  notification: KconNotification;
  onAction: (choice: 'yes' | 'no') => void;
}

export function NotificationActionCard({
  notification,
  onAction,
}: NotificationActionCardProps) {
  const themeId = useKconStore((s) => s.ui.theme);
  const tokens = THEMES[themeId];

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: tokens.surfaceCard,
          borderColor: tokens.line,
        },
      ]}
    >
      <View
        style={[
          styles.iconBox,
          { backgroundColor: tokens.brandSoft },
        ]}
      >
        <MascotImage name={notification.dino} size={34} />
      </View>

      <View style={styles.body}>
        <View style={styles.metaRow}>
          <Text
            numberOfLines={1}
            style={[styles.meta, { color: tokens.textSecondary }]}
          >
            {notification.meta}
          </Text>
          <Text style={[styles.time, { color: tokens.textSecondary }]}>
            {notification.timeLabel}
          </Text>
        </View>

        <Text style={[styles.title, { color: tokens.textPrimary }]}>
          {notification.title}
        </Text>
        <Text style={[styles.desc, { color: tokens.textSecondary }]}>
          {notification.desc}
        </Text>

        <View style={styles.actions}>
          <PillButton
            label={notification.yesLabel}
            variant="primary"
            compact
            onPress={() => onAction('yes')}
          />
          <PillButton
            label={notification.noLabel}
            variant="default"
            compact
            onPress={() => onAction('no')}
          />
          {notification.resolved ? (
            <View
              style={[
                styles.resolvedPill,
                {
                  borderColor: tokens.widgetPillBorder,
                  backgroundColor: tokens.surfaceTonalWidget,
                },
              ]}
            >
              <Text style={[styles.resolvedText, { color: tokens.widgetPillInk }]}>
                {notification.resolved}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: 11,
    padding: 13,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'flex-start',
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  body: {
    flex: 1,
    gap: 4,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  meta: {
    flex: 1,
    fontFamily: PRIMITIVES.fonts.viSemiBold,
    fontSize: 10.5,
  },
  time: {
    fontFamily: PRIMITIVES.fonts.numSemiBold,
    fontSize: 10.5,
  },
  title: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 13.5,
    lineHeight: 18,
  },
  desc: {
    fontFamily: PRIMITIVES.fonts.viRegular,
    fontSize: 11.5,
    lineHeight: 16.5,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  resolvedPill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  resolvedText: {
    fontFamily: PRIMITIVES.fonts.viSemiBold,
    fontSize: 10,
  },
});
