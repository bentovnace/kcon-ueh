import React, { useEffect } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bell, LayoutGrid, Plus } from 'lucide-react-native';
import { requestPinWidget } from 'react-native-android-widget';
import { PRIMITIVES, THEMES } from '../../theme/tokens';
import { useKconStore } from '../../store/kconStore';
import { GlassCard, MascotAssetName, MascotImage, PillButton } from '../atoms';
import { NotificationActionCard } from '../molecules';
import { requestKconAndroidWidgetUpdates } from '../../widgets/androidWidgetTaskHandler';

type AndroidWidgetName = 'KconCarousel4x2' | 'KconPill4x1' | 'KconMini2x2';

const HOME_WIDGET_OPTIONS: Array<{
  widgetName: AndroidWidgetName;
  title: string;
  sizeLabel: string;
  subtitle: string;
  mascot: MascotAssetName;
}> = [
  {
    widgetName: 'KconCarousel4x2',
    title: 'KCON Cơ hội & Lịch',
    sizeLabel: '4×2',
    subtitle: 'Hiển thị lịch tuần, kèo sắp đóng đơn và tiến độ ĐRL ngoài màn hình chính.',
    mascot: 'dino-orange-trophy',
  },
  {
    widgetName: 'KconPill4x1',
    title: 'KCON Sắp đóng đơn',
    sizeLabel: '4×1',
    subtitle: 'Thanh nhắc gọn sự kiện sắp hết hạn đăng ký.',
    mascot: 'dino-yellow-alert',
  },
  {
    widgetName: 'KconMini2x2',
    title: 'KCON Đếm ngược Mini',
    sizeLabel: '2×2',
    subtitle: 'Thẻ vuông gọn xem nhanh hạn chót & điểm ĐRL còn thiếu.',
    mascot: 'dino-celebrate',
  },
];

export function WidgetsStudioTemplate() {
  const themeId = useKconStore((s) => s.ui.theme);
  const notifications = useKconStore((s) => s.notifications);
  const activeNotifId = useKconStore((s) => s.ui.activeNotifId);
  const toastMessage = useKconStore((s) => s.ui.toastMessage);

  const setActiveNotifId = useKconStore((s) => s.setActiveNotifId);
  const handleNotifAction = useKconStore((s) => s.handleNotifAction);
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

  const handleAddWidget = async (widgetName: AndroidWidgetName, title: string) => {
    if (Platform.OS !== 'android') {
      showToast('Chức năng Thêm Widget hoạt động trên điện thoại Android');
      return;
    }
    try {
      await requestKconAndroidWidgetUpdates();
      const accepted = await requestPinWidget({ widgetName });
      if (accepted) {
        showToast(`Chọn "Thêm" để ghim ${title} ra màn hình chính`);
      } else {
        showToast('Giữ màn hình chính → Widget → chọn KCON để thêm');
      }
    } catch {
      showToast('Giữ màn hình chính → Widget → chọn KCON để thêm');
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: tokens.surfaceCanvas }]}>
      <SafeAreaView edges={['top']} style={styles.safe}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* 1. Thông báo */}
          <GlassCard style={styles.sectionCard}>
            <View style={styles.notifHeader}>
              <Bell size={16} color={tokens.brand} />
              <Text style={[styles.sectionTitle, { color: tokens.textPrimary }]}>
                Thông báo
              </Text>
            </View>

            {notifications.length > 0 ? (
              <>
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
              </>
            ) : (
              <Text style={[styles.sectionSub, { color: tokens.textSecondary }]}>
                Chưa có thông báo mới.
              </Text>
            )}
          </GlassCard>

          {/* 2. Thêm Widget ra màn hình chính */}
          <GlassCard style={styles.sectionCard}>
            <View style={styles.sectionHead}>
              <View style={styles.notifHeader}>
                <LayoutGrid size={16} color={tokens.brand} />
                <Text style={[styles.sectionTitle, { color: tokens.textPrimary }]}>
                  Widget màn hình chính
                </Text>
              </View>
              <Text style={[styles.sectionSub, { color: tokens.textSecondary }]}>
                Thêm Widget để xem nhanh lịch &amp; cơ hội KCON ngay trên màn hình điện thoại
              </Text>
            </View>

            <View style={styles.widgetList}>
              {HOME_WIDGET_OPTIONS.map((w) => (
                <View
                  key={w.widgetName}
                  style={[
                    styles.widgetRow,
                    {
                      backgroundColor: tokens.surfaceSubtle,
                      borderColor: tokens.line,
                    },
                  ]}
                >
                  <View style={styles.widgetThumb}>
                    <MascotImage name={w.mascot} size={42} />
                  </View>
                  <View style={styles.widgetCopy}>
                    <View style={styles.widgetTitleRow}>
                      <Text
                        numberOfLines={1}
                        style={[styles.widgetTitle, { color: tokens.textPrimary }]}
                      >
                        {w.title}
                      </Text>
                      <View style={[styles.sizeTag, { backgroundColor: tokens.brandSoft }]}>
                        <Text style={[styles.sizeTagText, { color: tokens.brand }]}>
                          {w.sizeLabel}
                        </Text>
                      </View>
                    </View>
                    <Text
                      numberOfLines={2}
                      style={[styles.widgetSub, { color: tokens.textSecondary }]}
                    >
                      {w.subtitle}
                    </Text>
                  </View>
                  <PillButton
                    label="Thêm Widget"
                    compact
                    variant="primary"
                    icon={<Plus size={12} color="#ffffff" />}
                    onPress={() => void handleAddWidget(w.widgetName, w.title)}
                  />
                </View>
              ))}
            </View>
          </GlassCard>
        </ScrollView>
      </SafeAreaView>

      {toastMessage ? (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      ) : null}
    </View>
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
    paddingTop: 10,
    paddingBottom: 96,
    gap: 12,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  sectionCard: {
    gap: 10,
  },
  sectionHead: {
    gap: 4,
  },
  notifHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 14,
  },
  sectionSub: {
    fontFamily: PRIMITIVES.fonts.viRegular,
    fontSize: 12,
    lineHeight: 17,
  },
  chipRow: {
    gap: 6,
  },
  widgetList: {
    gap: 9,
  },
  widgetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: 16,
    borderWidth: 1,
  },
  widgetThumb: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  widgetCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  widgetTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  widgetTitle: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 13,
    flexShrink: 1,
  },
  sizeTag: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 999,
  },
  sizeTagText: {
    fontFamily: PRIMITIVES.fonts.numBold,
    fontSize: 10,
  },
  widgetSub: {
    fontFamily: PRIMITIVES.fonts.viRegular,
    fontSize: 11,
    lineHeight: 15,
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
