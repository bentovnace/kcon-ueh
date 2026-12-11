import React from 'react';
import { NativeModules, Platform } from 'react-native';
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

const STORAGE_KEYS = {
  slide4x2: 'kcon_widget_slide_4x2',
  slide4x1: 'kcon_widget_slide_4x1',
  slide2x2: 'kcon_widget_slide_2x2',
} as const;

let pillSlideIdx = 0;
let miniSlideIdx = 0;

function getAsyncStorage(): {
  getItem: (k: string) => Promise<string | null>;
  setItem: (k: string, v: string) => Promise<void>;
} | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('@react-native-async-storage/async-storage');
    return mod?.default || mod || null;
  } catch {
    return null;
  }
}

async function readSlideIndex(key: string, fallback: number): Promise<number> {
  const storage = getAsyncStorage();
  if (!storage) return fallback;
  try {
    const raw = await storage.getItem(key);
    if (raw === null) return fallback;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

async function saveSlideIndex(key: string, val: number): Promise<void> {
  const storage = getAsyncStorage();
  if (!storage) return;
  try {
    await storage.setItem(key, String(val));
  } catch {
    // Ignore storage error in non-persistent environments
  }
}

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

function WidgetSlideControls({
  activeIndex,
  darkBackground,
  label,
}: {
  activeIndex: number;
  darkBackground: boolean;
  label: string;
}) {
  const pillBg = darkBackground
    ? ('rgba(255, 255, 255, 0.22)' as ColorProp)
    : ('rgba(17, 24, 39, 0.08)' as ColorProp);
  const textInk = darkBackground ? '#ffffff' : '#17181c';
  const activeDotBg = darkBackground ? '#ffffff' : '#f26c38';
  const inactiveDotBg = darkBackground
    ? ('rgba(255, 255, 255, 0.35)' as ColorProp)
    : ('rgba(17, 24, 39, 0.22)' as ColorProp);

  return (
    <FlexWidget
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        flexGap: 6,
        marginTop: 4,
      }}
    >
      <TextWidget
        text="‹"
        clickAction="PREV_SLIDE"
        style={{
          fontSize: 13,
          fontWeight: '800',
          color: toColorProp(textInk),
          backgroundColor: pillBg,
          paddingHorizontal: 9,
          paddingVertical: 3,
          borderRadius: 99,
        }}
      />

      <FlexWidget
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          flexGap: 4,
          backgroundColor: pillBg,
          paddingHorizontal: 8,
          paddingVertical: 4,
          borderRadius: 99,
        }}
      >
        {[0, 1, 2, 3].map((idx) => (
          <FlexWidget
            key={idx}
            clickAction="SELECT_SLIDE"
            clickActionData={{ slideIndex: idx }}
            style={{
              width: idx === activeIndex ? 14 : 6,
              height: 6,
              borderRadius: 99,
              backgroundColor: idx === activeIndex ? toColorProp(activeDotBg) : inactiveDotBg,
            }}
          />
        ))}
        <TextWidget
          text={`${activeIndex + 1}/4 · ${label}`}
          clickAction="NEXT_SLIDE"
          style={{
            fontSize: 9.5,
            fontWeight: '700',
            color: toColorProp(textInk),
            marginLeft: 4,
          }}
        />
      </FlexWidget>

      <TextWidget
        text="›"
        clickAction="NEXT_SLIDE"
        style={{
          fontSize: 13,
          fontWeight: '800',
          color: toColorProp(textInk),
          backgroundColor: pillBg,
          paddingHorizontal: 9,
          paddingVertical: 3,
          borderRadius: 99,
        }}
      />
    </FlexWidget>
  );
}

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
                  paddingVertical: 3.5,
                  width: 'match_parent',
                }}
                clickAction="OPEN_URI"
                clickActionData={{ uri: `kcon://activity/${row.activityId}` }}
              >
                <FlexWidget
                  style={{
                    width: 4,
                    height: 16,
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
                    fontSize: 12.5,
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
                paddingVertical: 6,
                width: 'match_parent',
              }}
              clickAction="OPEN_APP"
              clickActionData={{ screen: 'drl' }}
            >
              <FlexWidget
                style={{
                  width: 4,
                  height: 16,
                  borderRadius: 4,
                  backgroundColor: toColorProp(tokens.drlCompleted),
                  marginRight: 8,
                }}
              />
              <TextWidget
                text="Không có kèo phù hợp hôm nay"
                style={{
                  fontSize: 12.5,
                  fontWeight: '600',
                  color: toColorProp(tokens.textPrimary),
                }}
                maxLines={1}
              />
            </FlexWidget>
          )}
        </FlexWidget>

        <WidgetSlideControls activeIndex={0} darkBackground={false} label="Lịch tuần" />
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
          imageWidth={68}
          imageHeight={68}
          style={{ marginRight: -6, marginBottom: -8 }}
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
            style={{ fontSize: 25, fontWeight: '800', color: '#ffffff' }}
          />
          <TextWidget
            text={slide2.subText}
            style={{ fontSize: 11.5, fontWeight: '500', color: '#ffffff', marginTop: 2 }}
            maxLines={1}
          />
        </FlexWidget>

        <FlexWidget style={{ flexDirection: 'row', flexGap: 4, paddingRight: 76 }}>
          {slide2.drlPills.slice(0, 2).map((p) => (
            <TextWidget
              key={p.label}
              text={p.label}
              maxLines={1}
              truncate="END"
              style={{
                fontSize: 9.5,
                fontWeight: p.done ? '700' : '600',
                color: p.done ? toColorProp(tokens.brand) : '#ffffff',
                backgroundColor: p.done
                  ? '#ffffff'
                  : ('rgba(255, 255, 255, 0.18)' as ColorProp),
                paddingHorizontal: 7,
                paddingVertical: 2.5,
                borderRadius: 99,
              }}
            />
          ))}
        </FlexWidget>

        <WidgetSlideControls activeIndex={1} darkBackground label="Đếm ngược" />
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
          imageWidth={86}
          imageHeight={86}
          style={{ marginBottom: -4, marginRight: -4 }}
        />
      </FlexWidget>
    </OverlapWidget>
  );
}

export function KconAndroidPill4x1Widget({
  bundle,
  cardIndex = 0,
}: {
  bundle: R4WidgetBundle;
  cardIndex?: number;
}) {
  const tokens = THEMES.kqm;
  const cards = bundle.compact4x1Cards.length ? bundle.compact4x1Cards : [bundle.compact4x1];
  const safeIdx = ((cardIndex % cards.length) + cards.length) % cards.length;
  const card = cards[safeIdx];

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
        uri: card.activityId ? `kcon://activity/${card.activityId}` : 'kcon://home',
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
          image={MASCOT_ASSETS[card.mascotKey]}
          imageWidth={52}
          imageHeight={52}
          style={{ marginLeft: -2, marginBottom: -6 }}
        />
      </FlexWidget>

      <FlexWidget
        style={{
          height: 'match_parent',
          width: 'match_parent',
          paddingLeft: 56,
          paddingRight: 12,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <FlexWidget style={{ flexDirection: 'column', flex: 1 }}>
          <TextWidget
            text={card.title}
            style={{
              fontSize: 12.5,
              fontWeight: '700',
              color: toColorProp(tokens.textPrimary),
            }}
            maxLines={1}
          />
          <TextWidget
            text={card.subtitle}
            style={{
              fontSize: 10.5,
              fontWeight: '500',
              color: toColorProp(tokens.textSecondary),
            }}
            maxLines={1}
          />
        </FlexWidget>
        <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', flexGap: 6 }}>
          <TextWidget
            text={card.countdownShort}
            style={{
              fontSize: 10.5,
              fontWeight: '700',
              color: toColorProp(tokens.widgetPillInk),
            }}
          />
          <TextWidget
            text={`↻ ${safeIdx + 1}/${cards.length}`}
            clickAction="NEXT_PILL_SLIDE"
            style={{
              fontSize: 10,
              fontWeight: '700',
              color: '#ffffff',
              backgroundColor: toColorProp(tokens.brand),
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 99,
            }}
          />
        </FlexWidget>
      </FlexWidget>
    </OverlapWidget>
  );
}

export function KconAndroidMini2x2Widget({
  bundle,
  cardIndex = 0,
}: {
  bundle: R4WidgetBundle;
  cardIndex?: number;
}) {
  const cards = bundle.compact2x2Cards.length ? bundle.compact2x2Cards : [bundle.compact2x2];
  const safeIdx = ((cardIndex % cards.length) + cards.length) % cards.length;
  const card = cards[safeIdx];
  const bgPalette = ['#f59e0b', '#f26c38', '#0fa3b1', '#5e3bee'];
  const bg = bgPalette[safeIdx % bgPalette.length];

  return (
    <OverlapWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: toColorProp(bg),
        borderRadius: 26,
        overflow: 'hidden',
      }}
      clickAction="OPEN_URI"
      clickActionData={{
        uri: card.activityId ? `kcon://activity/${card.activityId}` : 'kcon://drl',
      }}
    >
      <FlexWidget
        style={{
          height: 'match_parent',
          width: 'match_parent',
          padding: 13,
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <FlexWidget style={{ flexDirection: 'column' }}>
          <FlexWidget
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              width: 'match_parent',
            }}
          >
            <TextWidget
              text={card.countdownLong}
              style={{ fontSize: 19, fontWeight: '800', color: '#ffffff' }}
            />
            <TextWidget
              text={`${safeIdx + 1}/${cards.length} ↻`}
              clickAction="NEXT_MINI_SLIDE"
              style={{
                fontSize: 9.5,
                fontWeight: '700',
                color: '#ffffff',
                backgroundColor: 'rgba(255, 255, 255, 0.24)' as ColorProp,
                paddingHorizontal: 7,
                paddingVertical: 2.5,
                borderRadius: 99,
              }}
            />
          </FlexWidget>
          <TextWidget
            text={card.title}
            style={{ fontSize: 11.5, fontWeight: '600', color: '#ffffff', marginTop: 4 }}
            maxLines={2}
          />
        </FlexWidget>
        <TextWidget
          text={card.drlTag}
          style={{ fontSize: 10, fontWeight: '700', color: '#ffffff' }}
          maxLines={1}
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
          image={MASCOT_ASSETS[card.mascotKey]}
          imageWidth={68}
          imageHeight={68}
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
        uri: slide3.activityId ? `kcon://activity/${slide3.activityId}` : 'kcon://home',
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
        <FlexWidget style={{ flexDirection: 'row', flexGap: 6 }}>
          <TextWidget
            text={slide3.countdownText}
            style={{
              fontSize: 10.5,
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

        <FlexWidget style={{ flexDirection: 'column', paddingRight: 80 }}>
          <TextWidget
            text={slide3.title}
            style={{ fontSize: 14.5, fontWeight: '700', color: '#16242a' }}
            maxLines={2}
          />
          <TextWidget
            text={slide3.metaLine}
            style={{ fontSize: 10.5, fontWeight: '500', color: '#475569', marginTop: 2 }}
            maxLines={1}
          />
        </FlexWidget>

        <WidgetSlideControls
          activeIndex={2}
          darkBackground={false}
          label={slide3.conflictLabel}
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
          image={MASCOT_ASSETS[slide3.mascotKey]}
          imageWidth={86}
          imageHeight={86}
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
          padding: 14,
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <FlexWidget style={{ flexDirection: 'column', paddingRight: 82 }}>
          <TextWidget
            text={slide4.kicker}
            style={{ fontSize: 10, fontWeight: '700', color: '#e9e4ff' }}
          />
          <TextWidget
            text={slide4.activitiesCountText}
            style={{ fontSize: 23, fontWeight: '800', color: '#ffffff' }}
          />
          <TextWidget
            text={`${slide4.scoreSubText} · ${slide4.milestoneLabel}`}
            style={{ fontSize: 11, fontWeight: '500', color: '#ffffff' }}
            maxLines={1}
          />
        </FlexWidget>

        <WidgetSlideControls
          activeIndex={3}
          darkBackground
          label={`${slide4.totalScore}% ĐRL`}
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
          image={MASCOT_ASSETS[slide4.mascotKey]}
          imageWidth={86}
          imageHeight={86}
          style={{ marginBottom: -4, marginRight: -4 }}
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
      return (
        <KconAndroidPill4x1Widget
          bundle={bundle}
          cardIndex={slideIdxOverride ?? pillSlideIdx}
        />
      );
    case 'KconMini2x2':
      return (
        <KconAndroidMini2x2Widget
          bundle={bundle}
          cardIndex={slideIdxOverride ?? miniSlideIdx}
        />
      );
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

  const widgetName = props.widgetInfo.widgetName;

  if (widgetName === 'KconPill4x1') {
    let idx = await readSlideIndex(STORAGE_KEYS.slide4x1, pillSlideIdx);
    if (props.widgetAction === 'WIDGET_CLICK' && props.clickAction === 'NEXT_PILL_SLIDE') {
      idx += 1;
    } else if (props.widgetAction === 'WIDGET_UPDATE') {
      idx += 1;
    }
    pillSlideIdx = idx;
    await saveSlideIndex(STORAGE_KEYS.slide4x1, idx);
    props.renderWidget(renderKconAndroidWidgetElement('KconPill4x1', idx));
    return;
  }

  if (widgetName === 'KconMini2x2') {
    let idx = await readSlideIndex(STORAGE_KEYS.slide2x2, miniSlideIdx);
    if (props.widgetAction === 'WIDGET_CLICK' && props.clickAction === 'NEXT_MINI_SLIDE') {
      idx += 1;
    } else if (props.widgetAction === 'WIDGET_UPDATE') {
      idx += 1;
    }
    miniSlideIdx = idx;
    await saveSlideIndex(STORAGE_KEYS.slide2x2, idx);
    props.renderWidget(renderKconAndroidWidgetElement('KconMini2x2', idx));
    return;
  }

  let cur4x2 = await readSlideIndex(STORAGE_KEYS.slide4x2, useKconStore.getState().ui.curSlide);
  if (props.widgetAction === 'WIDGET_CLICK') {
    if (props.clickAction === 'NEXT_SLIDE') {
      cur4x2 = (cur4x2 + 1) % 4;
    } else if (props.clickAction === 'PREV_SLIDE') {
      cur4x2 = (cur4x2 + 3) % 4;
    } else if (props.clickAction === 'SELECT_SLIDE') {
      const target = Number(props.clickActionData?.slideIndex);
      if (Number.isFinite(target)) {
        cur4x2 = ((target % 4) + 4) % 4;
      }
    }
  } else if (props.widgetAction === 'WIDGET_UPDATE') {
    cur4x2 = (cur4x2 + 1) % 4;
  }

  useKconStore.getState().goSlide(cur4x2);
  await saveSlideIndex(STORAGE_KEYS.slide4x2, cur4x2);
  props.renderWidget(renderKconAndroidWidgetElement('KconCarousel4x2', cur4x2));
}

export async function requestKconAndroidWidgetUpdates(): Promise<void> {
  if (Platform.OS !== 'android') return;

  const state = useKconStore.getState();
  const bundle = buildR4WidgetBundle({
    activities: state.activities,
    drlGroups: state.drlGroups,
    baseCompletedCount: state.baseCompletedCount,
    activeMascot: state.ui.activeMascot,
    nowIso: state.referenceNow,
  });

  const nativeSync = NativeModules?.KconWidgetSync as
    | { updateWidgetData?: (bundleJson: string) => void }
    | undefined;
  if (nativeSync?.updateWidgetData) {
    try {
      nativeSync.updateWidgetData(JSON.stringify(bundle));
      return;
    } catch {
      // Fallback below if native module is unavailable
    }
  }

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
