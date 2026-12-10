import React, { useEffect } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PRIMITIVES, THEMES } from '../../theme/tokens';
import { Leaf, Search, X } from 'lucide-react-native';
import { StatusTab } from '../../types/kcon';
import {
  getActiveWeekRange,
  isActivityDrlAllowed,
} from '../../utils/dateAndSchedule';
import { filterActivities, listUnitCodes } from '../../utils/activityFilters';
import { DRS_SEMESTER } from '../../store/drsCatalog';
import { useKconStore } from '../../store/kconStore';
import { GlassCard, PillButton } from '../atoms';
import {
  ActivityFeedCard,
  DrlRadialSummary,
  LiquidGlassHeader,
  WeekScheduleStrip,
} from '../organisms';

export interface StudentDashboardTemplateProps {
  onOpenLogin: () => void;
}

export function StudentDashboardTemplate({
  onOpenLogin,
}: StudentDashboardTemplateProps) {
  const themeId = useKconStore((s) => s.ui.theme);
  const toastMessage = useKconStore((s) => s.ui.toastMessage);
  const clearToast = useKconStore((s) => s.clearToast);
  const referenceNow = useKconStore((s) => s.referenceNow);
  const activities = useKconStore((s) => s.activities);
  const drlGroups = useKconStore((s) => s.drlGroups);
  const filters = useKconStore((s) => s.filters);

  const setDrlGroupFilter = useKconStore((s) => s.setDrlGroupFilter);
  const setTopicFilter = useKconStore((s) => s.setTopicFilter);
  const setStatusTab = useKconStore((s) => s.setStatusTab);
  const toggleIncludeCompletedDrl = useKconStore(
    (s) => s.toggleIncludeCompletedDrl,
  );
  const setSearchQuery = useKconStore((s) => s.setSearchQuery);
  const setUnitFilter = useKconStore((s) => s.setUnitFilter);
  const toggleGreenCampusOnly = useKconStore((s) => s.toggleGreenCampusOnly);
  const resetActivityFilters = useKconStore((s) => s.resetActivityFilters);

  const tokens = THEMES[themeId];

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => clearToast(), 2600);
    return () => clearTimeout(timer);
  }, [toastMessage, clearToast]);

  const weekRange = getActiveWeekRange(referenceNow, filters.weekOffset);
  const weekRangeLabel = `${weekRange.days[0].fullDate}–${weekRange.days[6].fullDate}`;

  const topics = Array.from(
    new Set(activities.map((a) => a.topic).filter(Boolean)),
  );

  const unitCodes = listUnitCodes(activities);
  const filteredActivities = filterActivities(
    activities,
    drlGroups,
    filters,
    referenceNow,
  );
  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.unitCode !== 'all' ||
    filters.greenCampusOnly ||
    filters.drsStatus !== 'all' ||
    filters.drlGroupId !== 'all' ||
    filters.topic !== 'all';

  const statusCounts = {
    suggested: activities.filter(
      (a) =>
        a.userStatus === 'suggested' &&
        isActivityDrlAllowed(a, drlGroups, filters.includeCompletedDrl),
    ).length,
    saved: activities.filter((a) => a.userStatus === 'saved').length,
    skipped: activities.filter((a) => a.userStatus === 'skipped').length,
  };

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
          {/* 1. Liquid Glass Header & Google Calendar Bar */}
          <GlassCard>
            <LiquidGlassHeader
              weekRangeLabel={weekRangeLabel}
              onOpenLogin={onOpenLogin}
            />
          </GlassCard>

          {/* 2. Khối Tiến độ 5 Nhóm ĐRL (DRS) */}
          <DrlRadialSummary />

          {/* 3. Lịch tuần (T2–CN) + Lịch kết hợp Ngày */}
          <WeekScheduleStrip />

          {/* 4. Bộ lọc & Tab Trạng thái */}
          <GlassCard style={styles.filterCard}>
            <View
              style={[
                styles.searchBar,
                {
                  backgroundColor: tokens.surfaceSubtle,
                  borderColor: tokens.line,
                },
              ]}
            >
              <Search size={14} color={tokens.textSecondary} />
              <TextInput
                value={filters.search}
                onChangeText={setSearchQuery}
                placeholder="Tìm tên hoặc mã hoạt động UEH..."
                placeholderTextColor={tokens.textSecondary}
                accessibilityLabel="Tìm hoạt động"
                autoCorrect={false}
                autoCapitalize="none"
                style={[
                  styles.searchInput,
                  { color: tokens.textPrimary },
                ]}
              />
              {filters.search.length > 0 ? (
                <Pressable
                  onPress={() => setSearchQuery('')}
                  accessibilityLabel="Xóa tìm kiếm"
                  hitSlop={8}
                >
                  <X size={14} color={tokens.textSecondary} />
                </Pressable>
              ) : null}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipScroll}
            >
              <View
                style={[
                  styles.semesterBadge,
                  { backgroundColor: tokens.brandSoft, borderColor: tokens.line },
                ]}
              >
                <Text style={[styles.semesterText, { color: tokens.brand }]}>
                  {DRS_SEMESTER}
                </Text>
              </View>
              <PillButton
                label="Green Campus"
                compact
                icon={
                  <Leaf
                    size={11}
                    color={
                      filters.greenCampusOnly ? '#ffffff' : tokens.drlCompleted
                    }
                  />
                }
                variant={filters.greenCampusOnly ? 'primary' : 'success'}
                style={
                  filters.greenCampusOnly
                    ? { backgroundColor: tokens.drlCompleted, borderColor: tokens.drlCompleted }
                    : undefined
                }
                onPress={toggleGreenCampusOnly}
              />
              <PillButton
                label="Tất cả đơn vị"
                compact
                variant={filters.unitCode === 'all' ? 'active' : 'default'}
                onPress={() => setUnitFilter('all')}
              />
              {unitCodes.map((u) => (
                <PillButton
                  key={u}
                  label={u}
                  compact
                  variant={filters.unitCode === u ? 'active' : 'default'}
                  onPress={() => setUnitFilter(u)}
                />
              ))}
              {hasActiveFilters ? (
                <PillButton
                  label="Đặt lại"
                  compact
                  variant="soft"
                  onPress={resetActivityFilters}
                />
              ) : null}
            </ScrollView>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipScroll}
            >
              <PillButton
                label="Tất cả ĐRL"
                compact
                variant={filters.drlGroupId === 'all' ? 'active' : 'default'}
                onPress={() => setDrlGroupFilter('all')}
              />
              {drlGroups.map((g) => (
                <PillButton
                  key={g.id}
                  label={g.shortName}
                  compact
                  variant={filters.drlGroupId === g.id ? 'active' : 'default'}
                  onPress={() => setDrlGroupFilter(g.id)}
                />
              ))}
            </ScrollView>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipScroll}
            >
              <PillButton
                label={`Chủ đề: Tất cả (${activities.length})`}
                compact
                variant={filters.topic === 'all' ? 'active' : 'default'}
                onPress={() => setTopicFilter('all')}
              />
              {topics.map((t) => (
                <PillButton
                  key={t}
                  label={t}
                  compact
                  variant={filters.topic === t ? 'active' : 'default'}
                  onPress={() => setTopicFilter(t)}
                />
              ))}
              <PillButton
                label="Hiện mục đủ ĐRL"
                compact
                variant={filters.includeCompletedDrl ? 'active' : 'default'}
                onPress={toggleIncludeCompletedDrl}
              />
            </ScrollView>

            <View
              style={[
                styles.statusSeg,
                {
                  backgroundColor: tokens.surfaceSubtle,
                  borderColor: tokens.line,
                },
              ]}
            >
              {(
                [
                  { id: 'suggested', label: `Gợi ý (${statusCounts.suggested})` },
                  { id: 'saved', label: `Đã chốt (+) ${statusCounts.saved}` },
                  { id: 'skipped', label: `Đã bỏ qua (−) ${statusCounts.skipped}` },
                ] as { id: StatusTab; label: string }[]
              ).map((tab) => {
                const active = filters.statusTab === tab.id;
                return (
                  <Pressable
                    key={tab.id}
                    onPress={() => setStatusTab(tab.id)}
                    style={[
                      styles.segBtn,
                      active && { backgroundColor: tokens.surfaceCard },
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.segText,
                        {
                          color: active ? tokens.textPrimary : tokens.textSecondary,
                          fontFamily: active
                            ? PRIMITIVES.fonts.viBold
                            : PRIMITIVES.fonts.viSemiBold,
                        },
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </GlassCard>

          {/* 5. Danh sách Thẻ Hoạt động */}
          <View style={styles.feedList}>
            {filteredActivities.length > 0 ? (
              filteredActivities.map((act, idx) => (
                <ActivityFeedCard
                  key={act.id}
                  activity={act}
                  isHero={idx === 0 && filters.statusTab === 'suggested'}
                />
              ))
            ) : (
              <GlassCard>
                <Text style={[styles.emptyFeed, { color: tokens.textSecondary }]}>
                  Không có hoạt động nào khớp bộ lọc hiện tại. Hãy thử bật Hiện mục đủ ĐRL hoặc đổi tab trạng thái.
                </Text>
              </GlassCard>
            )}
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
  filterCard: {
    gap: 9,
  },
  chipScroll: {
    gap: 6,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    height: 38,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    fontFamily: PRIMITIVES.fonts.viMedium,
    fontSize: 12.5,
    paddingVertical: 0,
    outlineStyle: 'none',
  } as never,
  semesterBadge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    justifyContent: 'center',
  },
  semesterText: {
    fontFamily: PRIMITIVES.fonts.numBold,
    fontSize: 10.5,
  },
  statusSeg: {
    flexDirection: 'row',
    borderRadius: 999,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 7,
    paddingHorizontal: 4,
    borderRadius: 999,
    alignItems: 'center',
  },
  segText: {
    fontSize: 11,
  },
  feedList: {
    gap: 10,
  },
  emptyFeed: {
    fontFamily: PRIMITIVES.fonts.viRegular,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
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
