import { ThemeId } from '../types/kcon';

/**
 * Layer 1: Design Primitives — Single Source of Truth matching /work/KCON/sample/widget-showcase.html
 */
export const PRIMITIVES = {
  fonts: {
    viRegular: 'BeVietnamPro_400Regular',
    viMedium: 'BeVietnamPro_500Medium',
    viSemiBold: 'BeVietnamPro_600SemiBold',
    viBold: 'BeVietnamPro_700Bold',
    viExtraBold: 'BeVietnamPro_800ExtraBold',
    numSemiBold: 'PlusJakartaSans_600SemiBold',
    numBold: 'PlusJakartaSans_700Bold',
    numExtraBold: 'PlusJakartaSans_800ExtraBold',
    ubuntuMedium: 'Ubuntu_500Medium',
    ubuntuBold: 'Ubuntu_700Bold',
    webViStack:
      '"Be Vietnam Pro", "Plus Jakarta Sans", "Ubuntu", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    webNumStack:
      '"Plus Jakarta Sans", "Be Vietnam Pro", "Ubuntu", -apple-system, sans-serif',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
  },
  radii: {
    sm: 12,
    md: 18,
    lg: 22,
    card: 24,
    widget: 26,
    sheet: 34,
    pill: 999,
  },
  palette: {
    bgLight: '#f3f4f8',
    panelLight: '#ffffff',
    inkLight: '#17181c',
    mutedLight: '#686d78',
    lineLight: 'rgba(17, 24, 39, 0.075)',

    bgDark: '#0f1219',
    panelDark: '#171b23',
    inkDark: '#f3f4f8',
    mutedDark: '#98a0b0',
    lineDark: 'rgba(255, 255, 255, 0.09)',

    coral: '#e55858',
    emerald: '#16a361',
    emeraldSoft: '#e6f7ee',
    emeraldSoftDark: 'rgba(46, 166, 106, 0.18)',
    teal: '#0fa3b1',
    tealSoft: '#e2f7f9',
    tealSoftDark: 'rgba(15, 163, 177, 0.18)',
    periwinkle: '#6d66e8',
    periwinkleSoft: '#eeecff',
    periwinkleSoftDark: 'rgba(117, 110, 232, 0.18)',
    gold: '#e5930a',
    goldSoft: '#fef5e0',
    goldSoftDark: 'rgba(245, 158, 11, 0.18)',

    peachBrand: '#f26c38',
    peachSoft: '#fff0e8',
    lavenderBrand: '#6c47ff',
    lavenderSoft: '#efeaff',
    mintBrand: '#1b8a55',
    mintSoft: '#e0f6ea',
    darkOrangeBrand: '#ff7c47',
    darkOrangeSoft: 'rgba(255, 124, 71, 0.16)',
  },
} as const;

export interface ThemeTokens {
  id: ThemeId;
  label: string;
  isDark: boolean;
  swatch: string;
  brand: string;
  brandGrad: readonly [string, string];
  brandSoft: string;
  surfaceCanvas: string;
  surfaceCard: string;
  surfaceSubtle: string;
  surfaceTonalWidget: string;
  widgetLine: string;
  widgetPillBorder: string;
  widgetPillInk: string;
  surfaceGlass: string;
  surfaceGlassStrong: string;
  borderGlass: string;
  line: string;
  textPrimary: string;
  textSecondary: string;
  textOnBrand: string;
  urgencyHot: string;
  urgencySoon: string;
  drlCompleted: string;
  drlCompletedSoft: string;
  drlMissing: string;
  scheduleFree: string;
  scheduleConflict: string;
  scheduleConflictSoft: string;
  periwinkle: string;
  periwinkleSoft: string;
  teal: string;
  tealSoft: string;
  wallpaperGrad: readonly [string, string, string];
  spotlightGrad: readonly [string, string];
  achieveGrad: readonly [string, string, string];
  compact2x2Grad: readonly [string, string];
}

/**
 * Layer 2: Semantic Roles for all 4 KCON Themes
 */
export const THEMES: Record<ThemeId, ThemeTokens> = {
  kqm: {
    id: 'kqm',
    label: 'Cam KQM',
    isDark: false,
    swatch: PRIMITIVES.palette.peachBrand,
    brand: PRIMITIVES.palette.peachBrand,
    brandGrad: ['#f36c3e', '#fb9a47'],
    brandSoft: PRIMITIVES.palette.peachSoft,
    surfaceCanvas: PRIMITIVES.palette.bgLight,
    surfaceCard: PRIMITIVES.palette.panelLight,
    surfaceSubtle: '#f7f8fb',
    surfaceTonalWidget: '#fff7f2',
    widgetLine: 'rgba(164, 114, 86, 0.14)',
    widgetPillBorder: 'rgba(164, 114, 86, 0.24)',
    widgetPillInk: '#6a4c3b',
    surfaceGlass: 'rgba(255, 255, 255, 0.72)',
    surfaceGlassStrong: 'rgba(255, 255, 255, 0.86)',
    borderGlass: 'rgba(255, 255, 255, 0.88)',
    line: PRIMITIVES.palette.lineLight,
    textPrimary: PRIMITIVES.palette.inkLight,
    textSecondary: PRIMITIVES.palette.mutedLight,
    textOnBrand: '#ffffff',
    urgencyHot: PRIMITIVES.palette.coral,
    urgencySoon: PRIMITIVES.palette.gold,
    drlCompleted: PRIMITIVES.palette.emerald,
    drlCompletedSoft: PRIMITIVES.palette.emeraldSoft,
    drlMissing: PRIMITIVES.palette.peachBrand,
    scheduleFree: PRIMITIVES.palette.emerald,
    scheduleConflict: PRIMITIVES.palette.gold,
    scheduleConflictSoft: PRIMITIVES.palette.goldSoft,
    periwinkle: PRIMITIVES.palette.periwinkle,
    periwinkleSoft: PRIMITIVES.palette.periwinkleSoft,
    teal: PRIMITIVES.palette.teal,
    tealSoft: PRIMITIVES.palette.tealSoft,
    wallpaperGrad: ['#d7e4d8', '#e8e5f5', '#f8e7dc'],
    spotlightGrad: ['#eefbf9', '#f5f3ff'],
    achieveGrad: ['#5e3bee', '#8e6bff', '#b18cff'],
    compact2x2Grad: ['#f59e0b', '#fb7185'],
  },
  lavender: {
    id: 'lavender',
    label: 'Lavender',
    isDark: false,
    swatch: PRIMITIVES.palette.lavenderBrand,
    brand: PRIMITIVES.palette.lavenderBrand,
    brandGrad: ['#6242f5', '#9b7bff'],
    brandSoft: PRIMITIVES.palette.lavenderSoft,
    surfaceCanvas: PRIMITIVES.palette.bgLight,
    surfaceCard: PRIMITIVES.palette.panelLight,
    surfaceSubtle: '#f7f8fb',
    surfaceTonalWidget: '#f8f5ff',
    widgetLine: 'rgba(108, 71, 255, 0.12)',
    widgetPillBorder: 'rgba(108, 71, 255, 0.25)',
    widgetPillInk: '#4f3a8f',
    surfaceGlass: 'rgba(255, 255, 255, 0.72)',
    surfaceGlassStrong: 'rgba(255, 255, 255, 0.86)',
    borderGlass: 'rgba(255, 255, 255, 0.88)',
    line: PRIMITIVES.palette.lineLight,
    textPrimary: PRIMITIVES.palette.inkLight,
    textSecondary: PRIMITIVES.palette.mutedLight,
    textOnBrand: '#ffffff',
    urgencyHot: PRIMITIVES.palette.coral,
    urgencySoon: PRIMITIVES.palette.gold,
    drlCompleted: PRIMITIVES.palette.emerald,
    drlCompletedSoft: PRIMITIVES.palette.emeraldSoft,
    drlMissing: PRIMITIVES.palette.lavenderBrand,
    scheduleFree: PRIMITIVES.palette.emerald,
    scheduleConflict: PRIMITIVES.palette.gold,
    scheduleConflictSoft: PRIMITIVES.palette.goldSoft,
    periwinkle: PRIMITIVES.palette.periwinkle,
    periwinkleSoft: PRIMITIVES.palette.periwinkleSoft,
    teal: PRIMITIVES.palette.teal,
    tealSoft: PRIMITIVES.palette.tealSoft,
    wallpaperGrad: ['#d7d2f8', '#e7ddf7', '#cde0f8'],
    spotlightGrad: ['#eefbf9', '#f5f3ff'],
    achieveGrad: ['#5e3bee', '#8e6bff', '#b18cff'],
    compact2x2Grad: ['#f59e0b', '#fb7185'],
  },
  ecovia: {
    id: 'ecovia',
    label: 'Mint',
    isDark: false,
    swatch: PRIMITIVES.palette.mintBrand,
    brand: PRIMITIVES.palette.mintBrand,
    brandGrad: ['#177a4c', '#39b873'],
    brandSoft: PRIMITIVES.palette.mintSoft,
    surfaceCanvas: PRIMITIVES.palette.bgLight,
    surfaceCard: PRIMITIVES.palette.panelLight,
    surfaceSubtle: '#f7f8fb',
    surfaceTonalWidget: '#f2fbf5',
    widgetLine: 'rgba(27, 138, 85, 0.13)',
    widgetPillBorder: 'rgba(27, 138, 85, 0.26)',
    widgetPillInk: '#1f5c3e',
    surfaceGlass: 'rgba(255, 255, 255, 0.72)',
    surfaceGlassStrong: 'rgba(255, 255, 255, 0.86)',
    borderGlass: 'rgba(255, 255, 255, 0.88)',
    line: PRIMITIVES.palette.lineLight,
    textPrimary: PRIMITIVES.palette.inkLight,
    textSecondary: PRIMITIVES.palette.mutedLight,
    textOnBrand: '#ffffff',
    urgencyHot: PRIMITIVES.palette.coral,
    urgencySoon: PRIMITIVES.palette.gold,
    drlCompleted: PRIMITIVES.palette.emerald,
    drlCompletedSoft: PRIMITIVES.palette.emeraldSoft,
    drlMissing: PRIMITIVES.palette.mintBrand,
    scheduleFree: PRIMITIVES.palette.emerald,
    scheduleConflict: PRIMITIVES.palette.gold,
    scheduleConflictSoft: PRIMITIVES.palette.goldSoft,
    periwinkle: PRIMITIVES.palette.periwinkle,
    periwinkleSoft: PRIMITIVES.palette.periwinkleSoft,
    teal: PRIMITIVES.palette.teal,
    tealSoft: PRIMITIVES.palette.tealSoft,
    wallpaperGrad: ['#cbead7', '#e4f2d8', '#cfeaf2'],
    spotlightGrad: ['#eefbf9', '#f5f3ff'],
    achieveGrad: ['#177a4c', '#2b9c62', '#39b873'],
    compact2x2Grad: ['#f59e0b', '#fb7185'],
  },
  dark: {
    id: 'dark',
    label: 'Dark',
    isDark: true,
    swatch: '#202530',
    brand: PRIMITIVES.palette.darkOrangeBrand,
    brandGrad: ['#d95226', '#f58a3c'],
    brandSoft: PRIMITIVES.palette.darkOrangeSoft,
    surfaceCanvas: PRIMITIVES.palette.bgDark,
    surfaceCard: PRIMITIVES.palette.panelDark,
    surfaceSubtle: '#1d222e',
    surfaceTonalWidget: '#202530',
    widgetLine: 'rgba(255, 255, 255, 0.08)',
    widgetPillBorder: 'rgba(255, 255, 255, 0.16)',
    widgetPillInk: '#d5dbe8',
    surfaceGlass: 'rgba(26, 31, 44, 0.78)',
    surfaceGlassStrong: 'rgba(20, 24, 36, 0.88)',
    borderGlass: 'rgba(255, 255, 255, 0.16)',
    line: PRIMITIVES.palette.lineDark,
    textPrimary: PRIMITIVES.palette.inkDark,
    textSecondary: PRIMITIVES.palette.mutedDark,
    textOnBrand: '#ffffff',
    urgencyHot: PRIMITIVES.palette.coral,
    urgencySoon: PRIMITIVES.palette.gold,
    drlCompleted: '#22c55e',
    drlCompletedSoft: PRIMITIVES.palette.emeraldSoftDark,
    drlMissing: PRIMITIVES.palette.darkOrangeBrand,
    scheduleFree: '#22c55e',
    scheduleConflict: '#f59e0b',
    scheduleConflictSoft: PRIMITIVES.palette.goldSoftDark,
    periwinkle: '#8b85f5',
    periwinkleSoft: PRIMITIVES.palette.periwinkleSoftDark,
    teal: '#5eead4',
    tealSoft: PRIMITIVES.palette.tealSoftDark,
    wallpaperGrad: ['#1b242c', '#202030', '#251e34'],
    spotlightGrad: ['#162b30', '#232138'],
    achieveGrad: ['#5e3bee', '#8e6bff', '#b18cff'],
    compact2x2Grad: ['#f59e0b', '#fb7185'],
  },
};

export const DRL_GROUP_COLORS: Record<string, string> = {
  academic: PRIMITIVES.palette.coral,
  volunteer: PRIMITIVES.palette.emerald,
  skills: PRIMITIVES.palette.periwinkle,
  union: PRIMITIVES.palette.teal,
  discipline: PRIMITIVES.palette.gold,
};

export function resolveDrlColor(colorToken: string, groupId?: string): string {
  if (colorToken && !colorToken.startsWith('var(')) return colorToken;
  if (colorToken === 'var(--coral)') return PRIMITIVES.palette.coral;
  if (colorToken === 'var(--emerald)') return PRIMITIVES.palette.emerald;
  if (colorToken === 'var(--periwinkle)') return PRIMITIVES.palette.periwinkle;
  if (colorToken === 'var(--teal)') return PRIMITIVES.palette.teal;
  if (colorToken === 'var(--gold)') return PRIMITIVES.palette.gold;
  if (groupId && DRL_GROUP_COLORS[groupId]) return DRL_GROUP_COLORS[groupId];
  return PRIMITIVES.palette.peachBrand;
}
