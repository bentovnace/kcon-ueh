import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Award } from 'lucide-react-native';
import { PRIMITIVES, THEMES } from '../../theme/tokens';
import { KconActivity } from '../../types/kcon';
import {
  formatCountdown,
  formatEventRange,
  formatPublishedAgo,
  formatTimeHM,
  isValidHttpUrl,
  stripLeadingEmoji,
} from '../../utils/dateAndSchedule';
import { useKconStore } from '../../store/kconStore';
import { ActionButtonRow, ActivityCardHeader, DrsMetaBadges } from '../molecules';

export interface ActivityFeedCardProps {
  activity: KconActivity;
  isHero?: boolean;
}

export function ActivityFeedCard({
  activity,
  isHero = false,
}: ActivityFeedCardProps) {
  const themeId = useKconStore((s) => s.ui.theme);
  const referenceNow = useKconStore((s) => s.referenceNow);
  const drlGroups = useKconStore((s) => s.drlGroups);
  const openSheet = useKconStore((s) => s.openSheet);
  const commitActivity = useKconStore((s) => s.commitActivity);
  const skipActivity = useKconStore((s) => s.skipActivity);
  const restoreActivity = useKconStore((s) => s.restoreActivity);
  const registerActivity = useKconStore((s) => s.registerActivity);
  const tokens = THEMES[themeId];

  const grp =
    drlGroups.find((g) => g.id === activity.drlGroupId) || drlGroups[0];
  const cd = formatCountdown(activity.regDeadlineAt, referenceNow);
  const metaLine = `${formatPublishedAgo(activity.publishedAt, referenceNow)} · ${activity.organizer} · ${activity.topic}`;

  const handleRegister = async () => {
    const url = await registerActivity(activity.id);
    if (url && isValidHttpUrl(url)) {
      try {
        await Linking.openURL(url);
      } catch {
        // toast already emitted
      }
    }
  };

  const innerContent = (
    <View style={styles.inner}>
      <ActivityCardHeader
        countdownLabel={cd.long}
        drlLabel={`${grp?.shortName || 'ĐRL'} · +${activity.drlPoints}đ`}
        conflictSummary={activity.conflictSummary}
        hasConflict={activity.hasConflict}
        isDrlDone={Boolean(grp?.done)}
        title={activity.title}
        metaLine={metaLine}
        isHero={isHero}
      />

      <DrsMetaBadges activity={activity} isHero={isHero} />

      <Text
        numberOfLines={3}
        style={[
          styles.desc,
          { color: isHero ? 'rgba(255,255,255,0.9)' : tokens.textPrimary },
        ]}
      >
        {activity.description}
      </Text>

      <View
        style={[
          styles.benefitBox,
          {
            backgroundColor: isHero
              ? 'rgba(255,255,255,0.16)'
              : tokens.surfaceSubtle,
            borderColor: isHero
              ? 'rgba(255,255,255,0.26)'
              : tokens.line,
          },
        ]}
      >
        <Award size={13} color={isHero ? '#ffffff' : tokens.brand} />
        <Text
          style={[
            styles.benefitText,
            { color: isHero ? '#ffffff' : tokens.textPrimary },
          ]}
        >
          {stripLeadingEmoji(activity.benefits)}
        </Text>
      </View>

      <View style={styles.infoGrid}>
        <View style={styles.infoCol}>
          <Text
            style={[
              styles.infoLabel,
              {
                color: isHero
                  ? 'rgba(255,255,255,0.8)'
                  : tokens.textSecondary,
              },
            ]}
          >
            Diễn ra ({activity.durationMinutes}p)
          </Text>
          <Text
            style={[
              styles.infoValue,
              { color: isHero ? '#ffffff' : tokens.textPrimary },
            ]}
          >
            {formatEventRange(activity.eventStartAt, activity.eventEndAt)}
          </Text>
        </View>
        <View style={styles.infoCol}>
          <Text
            style={[
              styles.infoLabel,
              {
                color: isHero
                  ? 'rgba(255,255,255,0.8)'
                  : tokens.textSecondary,
              },
            ]}
          >
            Địa điểm · Hạn ĐK
          </Text>
          <Text
            style={[
              styles.infoValue,
              { color: isHero ? '#ffffff' : tokens.textPrimary },
            ]}
          >
            {activity.location} · {formatTimeHM(activity.regDeadlineAt)}
          </Text>
        </View>
      </View>

      <ActionButtonRow
        userStatus={activity.userStatus}
        registeredClicked={activity.registeredClicked}
        isHero={isHero}
        onSkip={() => void skipActivity(activity.id)}
        onCommit={() => void commitActivity(activity.id)}
        onRestore={() => void restoreActivity(activity.id)}
        onRegister={() => void handleRegister()}
      />
    </View>
  );

  if (isHero) {
    return (
      <Pressable onPress={() => openSheet('detail', activity.id)}>
        <LinearGradient
          colors={[tokens.brandGrad[0], tokens.brandGrad[1]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.card}
        >
          {innerContent}
        </LinearGradient>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={() => openSheet('detail', activity.id)}
      style={[
        styles.card,
        {
          backgroundColor: tokens.surfaceCard,
          borderColor: tokens.line,
          borderWidth: 1,
        },
      ]}
    >
      {innerContent}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    padding: 15,
  },
  inner: {
    gap: 9,
  },
  desc: {
    fontFamily: PRIMITIVES.fonts.viRegular,
    fontSize: 12,
    lineHeight: 17.5,
  },
  benefitBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 7.5,
    borderRadius: 12,
    borderWidth: 1,
  },
  benefitText: {
    flex: 1,
    fontFamily: PRIMITIVES.fonts.viSemiBold,
    fontSize: 11.5,
  },
  infoGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  infoCol: {
    flex: 1,
  },
  infoLabel: {
    fontFamily: PRIMITIVES.fonts.viMedium,
    fontSize: 10.5,
    marginBottom: 2,
  },
  infoValue: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 11.5,
  },
});
