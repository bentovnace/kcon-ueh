import React from 'react';
import { Platform } from 'react-native';
import {
  ColorProp,
  FlexWidget,
  ImageWidget,
  OverlapWidget,
  requestWidgetUpdate,
  TextWidget,
  type WidgetTaskHandlerProps,
} from 'react-native-android-widget';
import { resolveDrlColor, THEMES } from '../theme/tokens';
import { useKconStore } from '../store/kconStore';
import {
  buildR4WidgetBundle,
  R4WidgetBundle,
  WidgetMascotKey,
} from './widgetDataProvider';

const MASCOT_ASSETS: Record<WidgetMascotKey, number> = {
  'dino-lavender-study': require('../../assets/mascots/dino-lavender-study.png'),
  'dino-urgent': require('../../assets/mascots/dino-urgent.png'),
  'dino-teal-wave': require('../../assets/mascots/dino-teal-wave.png'),
  'dino-orange-trophy': require('../../assets/mascots/dino-orange-trophy.png'),
  'dino-yellow-alert': require('../../assets/mascots/dino-yellow-alert.png'),
  'dino-celebrate': require('../../assets/mascots/dino-celebrate.png'),
  'dino-flex': require('../../assets/mascots/dino-flex.png'),
  'dino-fomo': require('../../assets/mascots/dino-fomo.png'),
};

function toColorProp(color: string): ColorProp {
  return (color.startsWith('#') || color.startsWith('rgba(')
    ? color
    : '#f26c38') as ColorProp;
}

export interface AndroidWidgetFlipperSpec {
  widgetName: 'KconCarousel4x2' | 'KconPill4x1' | 'KconMini2x2';
  adapterViewFlipper: {
    autoStart: true;
    flipIntervalMs: 4000;
    slides: ('slide1' | 'slide2' | 'slide3' | 'slide4')[];
  };
  usesNativeChronometer: boolean;
}

export const ANDROID_WIDGET_SPECS: Record<string, AndroidWidgetFlipperSpec> = {
  KconCarousel4x2: {
    widgetName: 'KconCarousel4x2',
    adapterViewFlipper: {
      autoStart: true,
      flipIntervalMs: 4000,
      slides: ['slide1', 'slide2', 'slide3', 'slide4'],
    },
    usesNativeChronometer: true,
  },
  KconPill4x1: {
    widgetName: 'KconPill4x1',
    adapterViewFlipper: {
      autoStart: true,
      flipIntervalMs: 4000,
      slides: ['slide3'],
    },
    usesNativeChronometer: true,
  },
  KconMini2x2: {
    widgetName: 'KconMini2x2',
    adapterViewFlipper: {
      autoStart: true,
      flipIntervalMs: 4000,
      slides: ['slide2'],
    },
    usesNativeChronometer: true,
  },
};

export function KconAndroidSlide1Widget({ bundle }: { bundle: R4WidgetBundle }) {
  const tokens = THEMES.kqm;
  const { slide1 } = bundle;
  return (
    <OverlapWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: toColorProp(tokens.surfaceTonalWidget),
        borderRadius: 26,
        overflow: 'hidden',
      }}
      clickAction="OPEN_APP"
      clickActionData={{ screen: 'week' }}
    >
      <FlexWidget
        style={{
          height: 'match_parent',
          width: 'match_parent',
          padding: 14,
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <FlexWidget
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            width: 'match_parent',
          }}
        >
          <TextWidget
            text={slide1.headerTitle}
            style={{
              fontSize: 12,
              fontWeight: '700',
              color: toColorProp(tokens.widgetPillInk),
            }}
          />
          <TextWidget
            text={slide1.headerStatusPill}
            style={{
              fontSize: 10,
              fontWeight: '600',
              color: toColorProp(tokens.widgetPillInk),
            }}
          />
        </FlexWidget>

        <FlexWidget
          style={{ flexDirection: 'column', width: 'match_parent', paddingRight: 44 }}
        >
          {slide1.rows.length > 0 ? (
            slide1.rows.map((row) => (
              <FlexWidget
                key={row.activityId}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 5,
                  width: 'match_parent',
                }}
                clickAction="OPEN_URI"
                clickActionData={{ uri: `kcon://activity/${row.activityId}` }}
              >
                <FlexWidget
                  style={{
                    width: 4,
                    height: 18,
                    borderRadius: 4,
                    backgroundColor: toColorProp(
                      resolveDrlColor(row.barColorToken, row.drlGroupId),
                    ),
                    marginRight: 8,
                  }}
                />
                <TextWidget
                  text={row.shortTitle}
                  style={{
                    fontSize: 13,
                    fontWeight: '600',
                    color: toColorProp(tokens.textPrimary),
                  }}
                  maxLines={1}
                />
                <TextWidget
                  text={row.timePill}
                  style={{
                    fontSize: 10,
                    fontWeight: '600',
                    color: toColorProp(tokens.widgetPillInk),
                    marginLeft: 8,
                  }}
                />
              </FlexWidget>
            ))
          ) : (
            <FlexWidget
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 8,
                width: 'match_parent',
              }}
              clickAction="OPEN_APP"
              clickActionData={{ screen: 'drl' }}
            >
              <FlexWidget
                style={{
                  width: 4,
                  height: 18,
                  borderRadius: 4,
                  backgroundColor: toColorProp(tokens.drlCompleted),
                  marginRight: 8,
                }}
              />
              <TextWidget
                text="Không có kèo phù hợp hôm nay"
                style={{
                  fontSize: 13,
                  fontWeight: '600',
                  color: toColorProp(tokens.textPrimary),
                }}
                maxLines={1}
              />
              <TextWidget
                text="Mở App"
                style={{
                  fontSize: 10,
                  fontWeight: '600',
                  color: toColorProp(tokens.widgetPillInk),
                  marginLeft: 8,
                }}
              />
            </FlexWidget>
          )}
        </FlexWidget>
      </FlexWidget>

      <FlexWidget
        style={{
          height: 'match_parent',
          width: 'match_parent',
          justifyContent: 'flex-end',
          alignItems: 'flex-end',
        }}
      >
        <ImageWidget
          image={MASCOT_ASSETS[slide1.mascotKey]}
          imageWidth={72}
          imageHeight={72}
          style={{ marginRight: -8, marginBottom: -10 }}
        />
      </FlexWidget>
    </OverlapWidget>
  );
}

export function KconAndroidSlide2Widget({ bundle }: { bundle: R4WidgetBundle }) {
  const tokens = THEMES.kqm;
  const { slide2 } = bundle;
  return (
    <OverlapWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: toColorProp(tokens.brand),
        borderRadius: 26,
        overflow: 'hidden',
      }}
      clickAction="OPEN_APP"
      clickActionData={{ screen: 'drl' }}
    >
      <FlexWidget
        style={{
          height: 'match_parent',
          width: 'match_parent',
          padding: 14,
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <FlexWidget
          style={{ flexDirection: 'column', width: 'match_parent', paddingRight: 84 }}
        >
          <TextWidget
            text={slide2.countdownText}
            style={{ fontSize: 26, fontWeight: '800', color: '#ffffff' }}
          />
          <TextWidget
            text={slide2.subText}
            style={{ fontSize: 12, fontWeight: '500', color: '#ffffff', marginTop: 3 }}
            maxLines={1}
          />
        </FlexWidget>

        <FlexWidget style={{ flexDirection: 'row', flexGap: 4, paddingRight: 76 }}>
          {slide2.drlPills.map((p) => (
            <TextWidget
              key={p.label}
              text={p.label}
              style={{
                fontSize: 10,
                fontWeight: p.done ? '700' : '600',
                color: p.done ? toColorProp(tokens.brand) : '#ffffff',
                backgroundColor: p.done
                  ? '#ffffff'
                  : ('rgba(255, 255, 255, 0.16)' as ColorProp),
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 99,
              }}
            />
          ))}
        </FlexWidget>
      </FlexWidget>

      <FlexWidget
        style={{
          height: 'match_parent',
          width: 'match_parent',
          justifyContent: 'flex-end',
          alignItems: 'flex-end',
        }}
      >
        <ImageWidget
          image={MASCOT_ASSETS[slide2.mascotKey]}
          imageWidth={102}
          imageHeight={102}
          style={{ marginBottom: -4 }}
        />
      </FlexWidget>
    </OverlapWidget>
  );
}

export function KconAndroidPill4x1Widget({ bundle }: { bundle: R4WidgetBundle }) {
  const tokens = THEMES.kqm;
  const { compact4x1 } = bundle;
  return (
    <OverlapWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: toColorProp(tokens.surfaceTonalWidget),
        borderRadius: 99,
        overflow: 'hidden',
      }}
      clickAction="OPEN_URI"
      clickActionData={{
        uri: compact4x1.activityId
          ? `kcon://activity/${compact4x1.activityId}`
          : 'kcon://home',
      }}
    >
      <FlexWidget
        style={{
          height: 'match_parent',
          width: 'match_parent',
          justifyContent: 'flex-end',
          alignItems: 'flex-start',
        }}
      >
        <ImageWidget
          image={MASCOT_ASSETS[compact4x1.mascotKey]}
          imageWidth={54}
          imageHeight={54}
          style={{ marginLeft: -2, marginBottom: -6 }}
        />
      </FlexWidget>

      <FlexWidget
        style={{
          height: 'match_parent',
          width: 'match_parent',
          paddingLeft: 60,
          paddingRight: 14,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <FlexWidget style={{ flexDirection: 'column', flex: 1 }}>
          <TextWidget
            text={compact4x1.title}
            style={{
              fontSize: 13,
              fontWeight: '700',
              color: toColorProp(tokens.textPrimary),
            }}
            maxLines={1}
          />
          <TextWidget
            text={compact4x1.subtitle}
            style={{
              fontSize: 11,
              fontWeight: '500',
              color: toColorProp(tokens.textSecondary),
            }}
            maxLines={1}
          />
        </FlexWidget>
        <TextWidget
          text={compact4x1.countdownShort}
          style={{
            fontSize: 11,
            fontWeight: '700',
            color: toColorProp(tokens.widgetPillInk),
          }}
        />
      </FlexWidget>
    </OverlapWidget>
  );
}

export function KconAndroidMini2x2Widget({ bundle }: { bundle: R4WidgetBundle }) {
  const { compact2x2 } = bundle;
  return (
    <OverlapWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: '#f59e0b',
        borderRadius: 26,
        overflow: 'hidden',
      }}
      clickAction="OPEN_URI"
      clickActionData={{
        uri: compact2x2.activityId
          ? `kcon://activity/${compact2x2.activityId}`
          : 'kcon://drl',
      }}
    >
      <FlexWidget
        style={{
          height: 'match_parent',
          width: 'match_parent',
          padding: 14,
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <FlexWidget style={{ flexDirection: 'column' }}>
          <TextWidget
            text={compact2x2.countdownLong}
            style={{ fontSize: 22, fontWeight: '800', color: '#ffffff' }}
          />
          <TextWidget
            text={compact2x2.title}
            style={{ fontSize: 12, fontWeight: '600', color: '#ffffff', marginTop: 4 }}
            maxLines={2}
          />
        </FlexWidget>
        <TextWidget
          text={compact2x2.drlTag}
          style={{ fontSize: 10, fontWeight: '700', color: '#ffffff' }}
        />
      </FlexWidget>

      <FlexWidget
        style={{
          height: 'match_parent',
          width: 'match_parent',
          justifyContent: 'flex-end',
          alignItems: 'flex-end',
        }}
      >
        <ImageWidget
          image={MASCOT_ASSETS[compact2x2.mascotKey]}
          imageWidth={74}
          imageHeight={74}
          style={{ marginRight: -6, marginBottom: -8 }}
        />
      </FlexWidget>
    </OverlapWidget>
  );
}

export function KconAndroidSlide3Widget({ bundle }: { bundle: R4WidgetBundle }) {
  const tokens = THEMES.kqm;
  const { slide3 } = bundle;
  return (
    <OverlapWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: '#eefbf9',
        borderRadius: 26,
        overflow: 'hidden',
      }}
      clickAction="OPEN_URI"
      clickActionData={{
        uri: slide3.activityId
          ? `kcon://activity/${slide3.activityId}`
          : 'kcon://home',
      }}
    >
      <FlexWidget
        style={{
          height: 'match_parent',
          width: 'match_parent',
          padding: 15,
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <FlexWidget style={{ flexDirection: 'row', flexGap: 6 }}>
          <TextWidget
            text={slide3.countdownText}
            style={{
              fontSize: 11,
              fontWeight: '700',
              color: '#0a7e8a',
              backgroundColor: toColorProp(tokens.tealSoft),
              paddingHorizontal: 9,
              paddingVertical: 3,
              borderRadius: 99,
            }}
          />
          <TextWidget
            text={slide3.drlTag}
            style={{
              fontSize: 10,
              fontWeight: '600',
              color: '#16242a',
            }}
          />
        </FlexWidget>

        <FlexWidget style={{ flexDirection: 'column', paddingRight: 84 }}>
          <TextWidget
            text={slide3.title}
            style={{ fontSize: 15, fontWeight: '700', color: '#16242a' }}
            maxLines={2}
          />
          <TextWidget
            text={slide3.metaLine}
            style={{ fontSize: 11, fontWeight: '500', color: '#475569', marginTop: 3 }}
            maxLines={1}
          />
        </FlexWidget>

        <FlexWidget style={{ flexDirection: 'row', flexGap: 6 }}>
          <TextWidget
            text={slide3.conflictLabel}
            style={{ fontSize: 10, fontWeight: '600', color: '#16242a' }}
          />
          {slide3.extraCountLabel ? (
            <TextWidget
              text={slide3.extraCountLabel}
              style={{ fontSize: 10, fontWeight: '600', color: '#16242a' }}
            />
          ) : null}
        </FlexWidget>
      </FlexWidget>

      <FlexWidget
        style={{
          height: 'match_parent',
          width: 'match_parent',
          justifyContent: 'flex-end',
          alignItems: 'flex-end',
        }}
      >
        <ImageWidget
          image={MASCOT_ASSETS[slide3.mascotKey]}
          imageWidth={102}
          imageHeight={102}
          style={{ marginRight: -6, marginBottom: -8 }}
        />
      </FlexWidget>
    </OverlapWidget>
  );
}

export function KconAndroidSlide4Widget({ bundle }: { bundle: R4WidgetBundle }) {
  const { slide4 } = bundle;
  return (
    <OverlapWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: '#5e3bee',
        borderRadius: 26,
        overflow: 'hidden',
      }}
      clickAction="OPEN_APP"
      clickActionData={{ screen: 'drl' }}
    >
      <FlexWidget
        style={{
          height: 'match_parent',
          width: 'match_parent',
          padding: 15,
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <FlexWidget style={{ flexDirection: 'column', paddingRight: 84 }}>
          <TextWidget
            text={slide4.kicker}
            style={{ fontSize: 10, fontWeight: '700', color: '#e9e4ff' }}
          />
          <TextWidget
            text={slide4.activitiesCountText}
            style={{ fontSize: 25, fontWeight: '800', color: '#ffffff' }}
          />
          <TextWidget
            text={slide4.scoreSubText}
            style={{ fontSize: 11.5, fontWeight: '500', color: '#ffffff' }}
          />
        </FlexWidget>

        <FlexWidget style={{ flexDirection: 'row', flexGap: 8, paddingRight: 84 }}>
          <TextWidget
            text={slide4.milestoneLabel}
            style={{ fontSize: 10.5, fontWeight: '600', color: '#ffffff' }}
          />
          <TextWidget
            text={`${slide4.totalScore}%`}
            style={{ fontSize: 10.5, fontWeight: '700', color: '#ffd166' }}
          />
        </FlexWidget>
      </FlexWidget>

      <FlexWidget
        style={{
          height: 'match_parent',
          width: 'match_parent',
          justifyContent: 'flex-end',
          alignItems: 'flex-end',
        }}
      >
        <ImageWidget
          image={MASCOT_ASSETS[slide4.mascotKey]}
          imageWidth={102}
          imageHeight={102}
          style={{ marginBottom: -4 }}
        />
      </FlexWidget>
    </OverlapWidget>
  );
}

export function renderKconAndroidWidgetElement(
  widgetName: string,
  slideIdxOverride?: number,
): React.JSX.Element {
  const state = useKconStore.getState();
  const bundle = buildR4WidgetBundle({
    activities: state.activities,
    drlGroups: state.drlGroups,
    baseCompletedCount: state.baseCompletedCount,
    activeMascot: state.ui.activeMascot,
    nowIso: state.referenceNow,
  });

  switch (widgetName) {
    case 'KconPill4x1':
      return <KconAndroidPill4x1Widget bundle={bundle} />;
    case 'KconMini2x2':
      return <KconAndroidMini2x2Widget bundle={bundle} />;
    case 'KconCarousel4x2':
    default: {
      const rawSlide = slideIdxOverride ?? state.ui.curSlide;
      const slideIdx = ((rawSlide % 4) + 4) % 4;
      if (slideIdx === 0) return <KconAndroidSlide1Widget bundle={bundle} />;
      if (slideIdx === 1) return <KconAndroidSlide2Widget bundle={bundle} />;
      if (slideIdx === 2) return <KconAndroidSlide3Widget bundle={bundle} />;
      return <KconAndroidSlide4Widget bundle={bundle} />;
    }
  }
}

export async function kconAndroidWidgetTaskHandler(props: WidgetTaskHandlerProps) {
  if (props.widgetAction === 'WIDGET_DELETED') {
    return;
  }

  if (
    props.widgetAction === 'WIDGET_CLICK' &&
    props.clickAction === 'NEXT_SLIDE'
  ) {
    const cur = useKconStore.getState().ui.curSlide;
    useKconStore.getState().goSlide(cur + 1);
  }

  props.renderWidget(renderKconAndroidWidgetElement(props.widgetInfo.widgetName));
}

export async function requestKconAndroidWidgetUpdates(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const widgetNames: ('KconCarousel4x2' | 'KconPill4x1' | 'KconMini2x2')[] = [
    'KconCarousel4x2',
    'KconPill4x1',
    'KconMini2x2',
  ];

  await Promise.all(
    widgetNames.map((widgetName) =>
      requestWidgetUpdate({
        widgetName,
        renderWidget: () => renderKconAndroidWidgetElement(widgetName),
        widgetNotFound: () => {
          // Widget not yet pinned on home screen
        },
      }).catch(() => undefined),
    ),
  );
}
