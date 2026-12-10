import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bell } from 'lucide-react-native';
import { PRIMITIVES, THEMES } from '../../theme/tokens';
import { MascotId } from '../../types/kcon';
import { useKconStore } from '../../store/kconStore';
import { GlassCard, MascotAssetName, PillButton } from '../atoms';
import { MascotChip, NotificationActionCard } from '../molecules';
import {
  AutoSlidingWidgetPreview,
  CompactWidgetsPanel,
} from '../organisms';
import { requestKconAndroidWidgetUpdates } from '../../widgets/androidWidgetTaskHandler';
import {
  dispatchAllKconScenarioNotifications,
  dispatchKconLocalNotification,
} from '../../widgets/notificationCategories';

const MASCOT_GALLERY: { id: MascotId; name: string; asset: MascotAssetName }[] = [
  { id: 'auto', name: 'Đa sắc', asset: 'dino-orange-trophy' },
  { id: 'orange', name: 'Cam Cúp', asset: 'dino-orange-trophy' },
  { id: 'lavender', name: 'Tím Lịch', asset: 'dino-lavender-study' },
  { id: 'teal', name: 'Ngọc Chào', asset: 'dino-teal-wave' },
  { id: 'yellow', name: 'Vàng Loa', asset: 'dino-yellow-alert' },
  { id: 'urgent', name: 'Xanh Gấp', asset: 'dino-urgent' },
  { id: 'celebrate', name: 'Xanh Kính', asset: 'dino-celebrate' },
  { id: 'flex', name: 'Xanh Flex', asset: 'dino-flex' },
  { id: 'fomo', name: 'Biển FOMO', asset: 'dino-fomo' },
];

export function WidgetsStudioTemplate() {
  const themeId = useKconStore((s) => s.ui.theme);
  const activeMascot = useKconStore((s) => s.ui.activeMascot);
  const notifications = useKconStore((s) => s.notifications);
  const activeNotifId = useKconStore((s) => s.ui.activeNotifId);
  const toastMessage = useKconStore((s) => s.ui.toastMessage);

  const setActiveMascot = useKconStore((s) => s.setActiveMascot);
  const setActiveNotifId = useKconStore((s) => s.setActiveNotifId);
  const handleNotifAction = useKconStore((s) => s.handleNotifAction);
  const openSheet = useKconStore((s) => s.openSheet);
  const showToast = useKconStore((s) => s.showToast);
  const clearToast = useKconStore((s) => s.clearToast);
  const tokens = THEMES[themeId];

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => clearToast(), 2600);
    return () => clearTimeout(timer);
  }, [toastMessage, clearToast]);

  const activeNotif =
    notifications.find((n) => n.id === activeNotifId) || notifications[0];

  return (
    <LinearGradient
      colors={[
        tokens.wallpaperGrad[0],
        tokens.wallpaperGrad[1],
        tokens.wallpaperGrad[2],
      ]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.root}
    >
      <SafeAreaView edges={['top']} style={styles.safe}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* 1. 8 Mascot Gallery & Selector */}
          <GlassCard style={styles.sectionCard}>
            <View style={styles.sectionHead}>
              <Text style={[styles.sectionTitle, { color: tokens.textPrimary }]}>
                Bộ 8 Mascot Rồng Đa Sắc KCON
              </Text>
              <Text style={[styles.sectionSub, { color: tokens.textSecondary }]}>
                Mỗi Widget phối 1 màu Rồng riêng — chạm để đồng bộ cả bộ
              </Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {MASCOT_GALLERY.map((m) => (
                <MascotChip
                  key={m.id}
                  id={m.id}
                  name={m.name}
                  assetName={m.asset}
                  active={activeMascot === m.id}
                  onPress={() => setActiveMascot(m.id)}
                />
              ))}
            </ScrollView>
          </GlassCard>

          {/* 2. Interactive Push Notification Center (Separated from Widgets per R4) */}
          <GlassCard style={styles.sectionCard}>
            <View style={styles.notifHeader}>
              <Bell size={15} color={tokens.brand} />
              <Text style={[styles.sectionTitle, { color: tokens.textPrimary }]}>
                Trung tâm Push Notification (tách khỏi Widget)
              </Text>
            </View>
            <Text style={[styles.sectionSub, { color: tokens.textSecondary }]}>
              Thao tác trực tiếp trên nút thông báo để đồng bộ trạng thái &amp; lịch:
            </Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {notifications.map((n) => (
                <PillButton
                  key={n.id}
                  label={n.tabLabel}
                  compact
                  variant={n.id === activeNotif?.id ? 'primary' : 'default'}
                  onPress={() => setActiveNotifId(n.id)}
                />
              ))}
            </ScrollView>

            {activeNotif ? (
              <NotificationActionCard
                notification={activeNotif}
                onAction={(choice) => void handleNotifAction(activeNotif.id, choice)}
              />
            ) : null}

            <View style={styles.nativeActionRow}>
              <PillButton
                label="Bắn Notify này (Android)"
                compact
                variant="primary"
                onPress={() => {
                  if (!activeNotif) return;
                  void dispatchKconLocalNotification(activeNotif, 1).then((id) => {
                    if (id) showToast('Đã lên lịch thông báo sau 1 giây — kiểm tra thanh Notify!');
                  });
                }}
              />
              <PillButton
                label="Test 4 kịch bản Notify"
                compact
                variant="default"
                onPress={() => {
                  void dispatchAllKconScenarioNotifications(notifications).then((ids) => {
                    if (ids.length > 0) {
                      showToast(`Đã lên lịch ${ids.length} kịch bản Notify cách nhau 3 giây!`);
                    }
                  });
                }}
              />
            </View>
          </GlassCard>

          {/* 3. Hero 4x2 Auto-Sliding Widget Carousel */}
          <AutoSlidingWidgetPreview />

          {/* 4. Compact 4x1 & 2x2 Pair */}
          <CompactWidgetsPanel />

          {/* 5. Quick-View Sheet & Widget Refresh Triggers */}
          <View style={styles.nativeActionRow}>
            <PillButton
              label="Mở Quick-View Theo Tab"
              variant="primary"
              onPress={() => openSheet('detail')}
            />
            <PillButton
              label="Làm mới Widget Android"
              variant="default"
              onPress={() => {
                void requestKconAndroidWidgetUpdates().then(() => {
                  showToast('Đã đồng bộ Widget màn hình chính');
                });
              }}
            />
          </View>
        </ScrollView>
      </SafeAreaView>

      {toastMessage ? (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      ) : null}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safe: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 96,
    gap: 12,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  sectionCard: {
    gap: 9,
  },
  sectionHead: {
    gap: 2,
  },
  notifHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 13.5,
  },
  sectionSub: {
    fontFamily: PRIMITIVES.fonts.viRegular,
    fontSize: 11.5,
  },
  chipRow: {
    gap: 6,
  },
  nativeActionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  toast: {
    position: 'absolute',
    bottom: 92,
    alignSelf: 'center',
    backgroundColor: '#1f1b18',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    maxWidth: '90%',
  },
  toastText: {
    fontFamily: PRIMITIVES.fonts.viSemiBold,
    fontSize: 12,
    color: '#ffffff',
  },
});
