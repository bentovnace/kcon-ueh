import { DrlGroup, KconActivity, MascotId } from '../types/kcon';
import { REFERENCE_NOW_ISO } from '../utils/dateAndSchedule';
import { buildR4WidgetBundle, R4WidgetBundle } from './widgetDataProvider';

export interface WidgetKitTimelineEntry {
  date: string;
  slideIndex: number;
  relevanceScore: number;
  usesNativeTimerStyle: boolean;
  timerTargetDate: string | null;
  deepLinkUri: string;
  bundle: R4WidgetBundle;
}

export interface WidgetKitTimelinePayload {
  appGroupId: string;
  kind: 'KconQuickGlanceWidget';
  supportedFamilies: ('systemMedium' | 'systemSmall' | 'accessoryRectangular')[];
  refreshPolicy: 'after_15_minutes';
  nextRefreshDate: string;
  supportsAppIntentSlideSwitch: boolean;
  entries: WidgetKitTimelineEntry[];
}

export function buildWidgetKitTimeline(params: {
  activities: KconActivity[];
  drlGroups: DrlGroup[];
  baseCompletedCount: number;
  activeMascot?: MascotId;
  nowIso?: string;
}): WidgetKitTimelinePayload {
  const nowIso = params.nowIso || REFERENCE_NOW_ISO;
  const nowMs = new Date(nowIso).getTime();
  const bundle = buildR4WidgetBundle(params);

  const entries: WidgetKitTimelineEntry[] = [0, 1, 2, 3].map((slideIndex) => {
    const entryDate = new Date(nowMs + slideIndex * 4000).toISOString();
    const deepLinkUri =
      slideIndex === 0
        ? 'kcon://sheet/week'
        : slideIndex === 1 || slideIndex === 3
          ? 'kcon://sheet/drl'
          : bundle.slide3.activityId
            ? `kcon://activity/${bundle.slide3.activityId}`
            : 'kcon://home';

    return {
      date: entryDate,
      slideIndex,
      relevanceScore: slideIndex === 2 && bundle.slide3.activityId ? 1.0 : 0.8,
      usesNativeTimerStyle: slideIndex === 1 && Boolean(bundle.slide2.targetDeadlineIso),
      timerTargetDate: bundle.slide2.targetDeadlineIso,
      deepLinkUri,
      bundle,
    };
  });

  return {
    appGroupId: 'group.vn.edu.ueh.kqm.kcon',
    kind: 'KconQuickGlanceWidget',
    supportedFamilies: ['systemMedium', 'systemSmall', 'accessoryRectangular'],
    refreshPolicy: 'after_15_minutes',
    nextRefreshDate: new Date(nowMs + 15 * 60000).toISOString(),
    supportsAppIntentSlideSwitch: true,
    entries,
  };
}
