import React, { useEffect } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Calendar,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  LogIn,
  LogOut,
  RefreshCw,
  Upload,
} from 'lucide-react-native';
import { PRIMITIVES, THEMES } from '../../theme/tokens';
import { KconCalendarEvent } from '../../types/kcon';
import { GCAL_CALENDAR_NAME, formatEventRange } from '../../utils/dateAndSchedule';
import { getApiDocsUrl } from '../../services/kconApi';
import { getProviderLabel } from '../../utils/providerLabel';
import { useKconStore } from '../../store/kconStore';
import { PillButton, StatusDot } from '../atoms';

/** Opens a native browser file picker on web only; never touches DOM globals on iOS/Android. */
function pickIcsFileOnWeb(onText: (text: string) => void): void {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.ics,text/calendar';
  input.onchange = () => {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onText(String(reader.result || ''));
    reader.readAsText(file);
  };
  input.click();
}

export interface GcalSyncCardProps {
  expanded: boolean;
  onToggleExpand: () => void;
}

export function GcalSyncCard({ expanded, onToggleExpand }: GcalSyncCardProps) {
  const themeId = useKconStore((s) => s.ui.theme);
  const auth = useKconStore((s) => s.auth);
  const kconCalendarEvents = useKconStore((s) => s.kconCalendarEvents);
  const syncCalendarNow = useKconStore((s) => s.syncCalendarNow);
  const simulateDeleteCalendarEvent = useKconStore(
    (s) => s.simulateDeleteCalendarEvent,
  );
  const uehProviderStatus = useKconStore((s) => s.uehProviderStatus);
  const loadUehProviderStatus = useKconStore((s) => s.loadUehProviderStatus);
  const importIcsTimetable = useKconStore((s) => s.importIcsTimetable);
  const showToast = useKconStore((s) => s.showToast);
  const tokens = THEMES[themeId];

  useEffect(() => {
    void loadUehProviderStatus();
  }, [loadUehProviderStatus]);

  const handleImportIcs = () => {
    if (Platform.OS === 'web') {
      pickIcsFileOnWeb((text) => void importIcsTimetable(text));
    } else {
      showToast('Chia sẻ tệp .ics từ Google Calendar hoặc UEH để nhập lịch học vào KCON');
    }
  };

  const handleOpenDocs = () => {
    void Linking.openURL(getApiDocsUrl()).catch(() => {
      showToast('Không thể mở trang API Docs lúc này');
    });
  };

  return (
    <View style={[styles.panel, { borderTopColor: tokens.line }]}>
      <View style={styles.topRow}>
        <View style={styles.calLabelPill}>
          <Calendar size={12} color={tokens.textPrimary} />
          <Text style={[styles.calLabelText, { color: tokens.textPrimary }]}>
            Google Calendar
          </Text>
        </View>

        <View style={styles.topActions}>
          <PillButton
            label={auth.syncing ? 'Đang đồng bộ...' : 'Đồng bộ'}
            compact
            variant="soft"
            icon={<RefreshCw size={11} color={tokens.brand} />}
            onPress={() => void syncCalendarNow()}
          />
          <Pressable
            onPress={onToggleExpand}
            style={[
              styles.expandBtn,
              { backgroundColor: tokens.surfaceCard, borderColor: tokens.line },
            ]}
          >
            {expanded ? (
              <ChevronDown size={12} color={tokens.textPrimary} />
            ) : (
              <ChevronRight size={12} color={tokens.textPrimary} />
            )}
            <Text style={[styles.expandText, { color: tokens.textPrimary }]}>
              Lịch phụ ({kconCalendarEvents.length})
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.statusRow}>
        <StatusDot
          size={6}
          color={auth.connected ? tokens.drlCompleted : tokens.brand}
        />
        <Text
          numberOfLines={1}
          style={[styles.statusText, { color: tokens.textSecondary }]}
        >
          {auth.syncStatusText}
        </Text>
      </View>

      <View style={styles.providerRow}>
        <View
          style={[
            styles.providerBadge,
            { backgroundColor: tokens.brandSoft, borderColor: tokens.line },
          ]}
        >
          <Text style={[styles.providerBadgeText, { color: tokens.brand }]}>
            {getProviderLabel(uehProviderStatus?.mode)}
          </Text>
        </View>
        <PillButton
          label="Nhập .ics UEH"
          compact
          icon={<Upload size={11} color={tokens.textPrimary} />}
          onPress={handleImportIcs}
        />
        <PillButton
          label="API Docs"
          compact
          icon={<ExternalLink size={11} color={tokens.textPrimary} />}
          onPress={handleOpenDocs}
        />
      </View>

      {expanded ? (
        <View style={styles.calList}>
          <Text style={[styles.calHeading, { color: tokens.textSecondary }]}>
            Lịch phụ &ldquo;{GCAL_CALENDAR_NAME}&rdquo; ({kconCalendarEvents.length} sự kiện)
          </Text>
          {kconCalendarEvents.length > 0 ? (
            kconCalendarEvents.map((ce: KconCalendarEvent) => (
              <View
                key={ce.id}
                style={[
                  styles.calItem,
                  {
                    backgroundColor: tokens.isDark
                      ? 'rgba(255,255,255,0.05)'
                      : 'rgba(255,255,255,0.68)',
                    borderColor: tokens.line,
                  },
                ]}
              >
                <View style={styles.calItemInfo}>
                  <Text
                    numberOfLines={1}
                    style={[styles.calItemTitle, { color: tokens.textPrimary }]}
                  >
                    {ce.summary}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.calItemMeta, { color: tokens.textSecondary }]}
                  >
                    {formatEventRange(ce.startAt, ce.endAt)} · {ce.reminderText}
                  </Text>
                </View>
                <Pressable
                  onPress={() => void simulateDeleteCalendarEvent(ce.id)}
                  style={[
                    styles.removeBtn,
                    { backgroundColor: tokens.surfaceCard, borderColor: tokens.line },
                  ]}
                >
                  <Text style={[styles.removeBtnText, { color: tokens.textSecondary }]}>
                    Gỡ lịch
                  </Text>
                </Pressable>
              </View>
            ))
          ) : (
            <Text style={[styles.emptyText, { color: tokens.textSecondary }]}>
              Chưa có sự kiện nào trong lịch phụ KCON.
            </Text>
          )}
        </View>
      ) : null}
    </View>
  );
}

export interface LiquidGlassHeaderProps {
  weekRangeLabel: string;
  onOpenLogin: () => void;
}

export function LiquidGlassHeader({
  weekRangeLabel,
  onOpenLogin,
}: LiquidGlassHeaderProps) {
  const themeId = useKconStore((s) => s.ui.theme);
  const setTheme = useKconStore((s) => s.setTheme);
  const auth = useKconStore((s) => s.auth);
  const logout = useKconStore((s) => s.logout);
  const calPreviewOpen = useKconStore((s) => s.ui.calPreviewOpen);
  const toggleCalPreview = useKconStore((s) => s.toggleCalPreview);
  const tokens = THEMES[themeId];

  const titleText =
    auth.isSignedIn && auth.role === 'student'
      ? auth.userName
      : 'KCON · Sinh viên UEH';
  const subText =
    auth.isSignedIn && auth.userEmail
      ? `${auth.userEmail} · ${weekRangeLabel}`
      : `Chớp một Glance, Chốt từng Chance · ${weekRangeLabel}`;

  return (
    <View style={styles.headerWrap}>
      <View style={styles.headerTop}>
        <View style={styles.titleBlock}>
          <Text numberOfLines={1} style={[styles.h2, { color: tokens.textPrimary }]}>
            {titleText}
          </Text>
          <Text numberOfLines={1} style={[styles.sub, { color: tokens.textSecondary }]}>
            {subText}
          </Text>
        </View>

        <View style={styles.headerButtons}>
          <Pressable
            onPress={toggleCalPreview}
            style={[
              styles.modePill,
              {
                backgroundColor: auth.connected
                  ? tokens.drlCompletedSoft
                  : tokens.brandSoft,
                borderColor: auth.connected
                  ? 'rgba(22,163,97,0.22)'
                  : 'rgba(242,108,56,0.22)',
              },
            ]}
          >
            <StatusDot
              size={6}
              color={auth.connected ? tokens.drlCompleted : tokens.brand}
            />
            <Text
              style={[
                styles.modePillText,
                {
                  color: auth.connected ? tokens.drlCompleted : tokens.brand,
                },
              ]}
            >
              {auth.connected ? 'Google Cal Live' : 'Google Cal'}
            </Text>
          </Pressable>

          {auth.isSignedIn ? (
            <PillButton
              label="Đăng xuất"
              compact
              icon={<LogOut size={11} color={tokens.textPrimary} />}
              onPress={() => {
                void logout();
                onOpenLogin();
              }}
            />
          ) : (
            <PillButton
              label="Đăng nhập"
              compact
              icon={<LogIn size={11} color={tokens.textPrimary} />}
              onPress={onOpenLogin}
            />
          )}
        </View>
      </View>

      {/* 4-theme switcher dots matching widget-showcase.html */}
      <View style={styles.themeRow}>
        {(Object.keys(THEMES) as Array<keyof typeof THEMES>).map((tKey) => {
          const item = THEMES[tKey];
          const active = tKey === themeId;
          return (
            <Pressable
              key={tKey}
              onPress={() => setTheme(tKey)}
              style={[
                styles.themeChip,
                {
                  backgroundColor: active ? tokens.brand : tokens.surfaceCard,
                  borderColor: active ? tokens.brand : tokens.line,
                },
              ]}
            >
              <View
                style={[
                  styles.swatch,
                  {
                    backgroundColor: item.swatch,
                    borderWidth: active ? 1.5 : 0,
                    borderColor: '#ffffff',
                  },
                ]}
              />
              <Text
                style={[
                  styles.themeChipText,
                  { color: active ? '#ffffff' : tokens.textPrimary },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <GcalSyncCard expanded={calPreviewOpen} onToggleExpand={toggleCalPreview} />
    </View>
  );
}

const styles = StyleSheet.create({
  headerWrap: {
    gap: 10,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  h2: {
    fontFamily: PRIMITIVES.fonts.viExtraBold,
    fontSize: 16,
    letterSpacing: -0.3,
  },
  sub: {
    fontFamily: PRIMITIVES.fonts.viMedium,
    fontSize: 11,
    marginTop: 2,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  modePillText: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 10.5,
  },
  themeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  themeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  swatch: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  themeChipText: {
    fontFamily: PRIMITIVES.fonts.viSemiBold,
    fontSize: 11,
  },
  panel: {
    borderTopWidth: 1,
    paddingTop: 9,
    gap: 7,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  calLabelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  calLabelText: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 11.5,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  expandBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  expandText: {
    fontFamily: PRIMITIVES.fonts.viSemiBold,
    fontSize: 11,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  providerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  providerBadge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  providerBadgeText: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 10.5,
  },
  statusText: {
    fontFamily: PRIMITIVES.fonts.viRegular,
    fontSize: 11,
    flex: 1,
  },
  calList: {
    gap: 6,
    marginTop: 2,
  },
  calHeading: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 11,
  },
  calItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  calItemInfo: {
    flex: 1,
    minWidth: 0,
  },
  calItemTitle: {
    fontFamily: PRIMITIVES.fonts.viBold,
    fontSize: 11.5,
  },
  calItemMeta: {
    fontFamily: PRIMITIVES.fonts.viRegular,
    fontSize: 10.5,
    marginTop: 1,
  },
  removeBtn: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  removeBtnText: {
    fontFamily: PRIMITIVES.fonts.numBold,
    fontSize: 10,
  },
  emptyText: {
    fontFamily: PRIMITIVES.fonts.viRegular,
    fontSize: 11.5,
  },
});
