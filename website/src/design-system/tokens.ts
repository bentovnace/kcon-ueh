import type { KconTheme } from '../types/kcon';

export interface ThemeTokens {
  id: KconTheme;
  label: string;
  swatch: string;
  primitives: {
    bg: string;
    panel: string;
    ink: string;
    muted: string;
    line: string;
    wCream: string;
    wCreamLine: string;
    wPillBorder: string;
    wPillInk: string;
    brand: string;
    brandGrad: string;
    brandSoft: string;
    coral: string;
    emerald: string;
    emeraldSoft: string;
    teal: string;
    tealSoft: string;
    periwinkle: string;
    periwinkleSoft: string;
    gold: string;
    goldSoft: string;
    wallpaper: string;
  };
  roles: {
    surfaceCanvas: string;
    surfaceCard: string;
    surfaceSubtle: string;
    surfaceTonalWidget: string;
    surfaceHeroCard: string;
    surfaceGlass: string;
    borderGlass: string;
    shadowCard: string;
    textPrimary: string;
    textSecondary: string;
    textOnBrand: string;
    urgencyHot: string;
    urgencySoon: string;
    drlCompleted: string;
    drlMissing: string;
    scheduleFree: string;
    scheduleConflict: string;
  };
}

export const TYPOGRAPHY = {
  fontVi: '"Be Vietnam Pro", "Plus Jakarta Sans", "Ubuntu", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  fontNum: '"Plus Jakarta Sans", "Be Vietnam Pro", "Ubuntu", -apple-system, sans-serif',
} as const;

export const RADII = {
  card: '26px',
  split: '28px',
  header: '22px',
  tile: '16px',
  input: '12px',
  pill: '999px',
} as const;

const SHARED_ACCENTS = {
  coral: '#e55858',
  emerald: '#16a361',
  emeraldSoft: '#e6f7ee',
  teal: '#0fa3b1',
  tealSoft: '#e2f7f9',
  periwinkle: '#6d66e8',
  periwinkleSoft: '#eeecff',
  gold: '#e5930a',
  goldSoft: '#fef5e0',
};

export const THEMES: Record<KconTheme, ThemeTokens> = {
  kqm: {
    id: 'kqm',
    label: 'Cam KQM',
    swatch: '#f26c38',
    primitives: {
      bg: '#f3f4f8',
      panel: '#ffffff',
      ink: '#17181c',
      muted: '#686d78',
      line: 'rgba(17, 24, 39, 0.075)',
      wCream: '#fff7f2',
      wCreamLine: 'rgba(164, 114, 86, 0.14)',
      wPillBorder: 'rgba(164, 114, 86, 0.24)',
      wPillInk: '#6a4c3b',
      brand: '#f26c38',
      brandGrad: 'linear-gradient(125deg, #f36c3e 0%, #fb9a47 100%)',
      brandSoft: '#fff0e8',
      ...SHARED_ACCENTS,
      wallpaper: 'linear-gradient(155deg, #d7e4d8 0%, #e8e5f5 48%, #f8e7dc 100%)',
    },
    roles: {
      surfaceCanvas: '#f3f4f8',
      surfaceCard: '#ffffff',
      surfaceSubtle: '#f7f8fb',
      surfaceTonalWidget: '#fff7f2',
      surfaceHeroCard: 'linear-gradient(125deg, #f36c3e 0%, #fb9a47 100%)',
      surfaceGlass: 'rgba(255, 255, 255, 0.62)',
      borderGlass: 'rgba(255, 255, 255, 0.82)',
      shadowCard: '0 4px 24px -4px rgba(15, 23, 42, 0.055), 0 1px 3px rgba(15, 23, 42, 0.03)',
      textPrimary: '#17181c',
      textSecondary: '#686d78',
      textOnBrand: '#ffffff',
      urgencyHot: '#e55858',
      urgencySoon: '#e5930a',
      drlCompleted: '#16a361',
      drlMissing: '#f26c38',
      scheduleFree: '#16a361',
      scheduleConflict: '#e5930a',
    },
  },
  lavender: {
    id: 'lavender',
    label: 'Lavender',
    swatch: '#6c47ff',
    primitives: {
      bg: '#f3f4f8',
      panel: '#ffffff',
      ink: '#17181c',
      muted: '#686d78',
      line: 'rgba(17, 24, 39, 0.075)',
      wCream: '#f8f5ff',
      wCreamLine: 'rgba(108, 71, 255, 0.12)',
      wPillBorder: 'rgba(108, 71, 255, 0.25)',
      wPillInk: '#4f3a8f',
      brand: '#6c47ff',
      brandGrad: 'linear-gradient(125deg, #6242f5 0%, #9b7bff 100%)',
      brandSoft: '#efeaff',
      ...SHARED_ACCENTS,
      wallpaper: 'linear-gradient(180deg, #d7d2f8 0%, #e7ddf7 50%, #cde0f8 100%)',
    },
    roles: {
      surfaceCanvas: '#f3f4f8',
      surfaceCard: '#ffffff',
      surfaceSubtle: '#f7f8fb',
      surfaceTonalWidget: '#f8f5ff',
      surfaceHeroCard: 'linear-gradient(125deg, #6242f5 0%, #9b7bff 100%)',
      surfaceGlass: 'rgba(255, 255, 255, 0.62)',
      borderGlass: 'rgba(255, 255, 255, 0.82)',
      shadowCard: '0 4px 24px -4px rgba(15, 23, 42, 0.055), 0 1px 3px rgba(15, 23, 42, 0.03)',
      textPrimary: '#17181c',
      textSecondary: '#686d78',
      textOnBrand: '#ffffff',
      urgencyHot: '#e55858',
      urgencySoon: '#e5930a',
      drlCompleted: '#16a361',
      drlMissing: '#6c47ff',
      scheduleFree: '#16a361',
      scheduleConflict: '#e5930a',
    },
  },
  ecovia: {
    id: 'ecovia',
    label: 'Mint',
    swatch: '#1b8a55',
    primitives: {
      bg: '#f3f4f8',
      panel: '#ffffff',
      ink: '#17181c',
      muted: '#686d78',
      line: 'rgba(17, 24, 39, 0.075)',
      wCream: '#f2fbf5',
      wCreamLine: 'rgba(27, 138, 85, 0.13)',
      wPillBorder: 'rgba(27, 138, 85, 0.26)',
      wPillInk: '#1f5c3e',
      brand: '#1b8a55',
      brandGrad: 'linear-gradient(125deg, #177a4c 0%, #39b873 100%)',
      brandSoft: '#e0f6ea',
      ...SHARED_ACCENTS,
      wallpaper: 'linear-gradient(180deg, #cbead7 0%, #e4f2d8 50%, #cfeaf2 100%)',
    },
    roles: {
      surfaceCanvas: '#f3f4f8',
      surfaceCard: '#ffffff',
      surfaceSubtle: '#f7f8fb',
      surfaceTonalWidget: '#f2fbf5',
      surfaceHeroCard: 'linear-gradient(125deg, #177a4c 0%, #39b873 100%)',
      surfaceGlass: 'rgba(255, 255, 255, 0.62)',
      borderGlass: 'rgba(255, 255, 255, 0.82)',
      shadowCard: '0 4px 24px -4px rgba(15, 23, 42, 0.055), 0 1px 3px rgba(15, 23, 42, 0.03)',
      textPrimary: '#17181c',
      textSecondary: '#686d78',
      textOnBrand: '#ffffff',
      urgencyHot: '#e55858',
      urgencySoon: '#e5930a',
      drlCompleted: '#16a361',
      drlMissing: '#1b8a55',
      scheduleFree: '#16a361',
      scheduleConflict: '#e5930a',
    },
  },
  dark: {
    id: 'dark',
    label: 'Dark',
    swatch: '#202530',
    primitives: {
      bg: '#0f1219',
      panel: '#171b23',
      ink: '#f3f4f8',
      muted: '#98a0b0',
      line: 'rgba(255, 255, 255, 0.09)',
      wCream: '#202530',
      wCreamLine: 'rgba(255, 255, 255, 0.08)',
      wPillBorder: 'rgba(255, 255, 255, 0.16)',
      wPillInk: '#d5dbe8',
      brand: '#ff7c47',
      brandGrad: 'linear-gradient(125deg, #d95226 0%, #f58a3c 100%)',
      brandSoft: 'rgba(255, 124, 71, 0.16)',
      coral: '#e55858',
      emerald: '#16a361',
      emeraldSoft: 'rgba(46, 166, 106, 0.18)',
      teal: '#0fa3b1',
      tealSoft: 'rgba(15, 163, 177, 0.18)',
      periwinkle: '#6d66e8',
      periwinkleSoft: 'rgba(117, 110, 232, 0.18)',
      gold: '#e5930a',
      goldSoft: 'rgba(245, 158, 11, 0.18)',
      wallpaper: 'linear-gradient(180deg, #1b242c 0%, #202030 52%, #251e34 100%)',
    },
    roles: {
      surfaceCanvas: '#0f1219',
      surfaceCard: '#171b23',
      surfaceSubtle: '#1d222e',
      surfaceTonalWidget: '#202530',
      surfaceHeroCard: 'linear-gradient(125deg, #d95226 0%, #f58a3c 100%)',
      surfaceGlass: 'rgba(26, 31, 44, 0.72)',
      borderGlass: 'rgba(255, 255, 255, 0.14)',
      shadowCard: '0 12px 32px -6px rgba(0, 0, 0, 0.45)',
      textPrimary: '#f3f4f8',
      textSecondary: '#98a0b0',
      textOnBrand: '#ffffff',
      urgencyHot: '#e55858',
      urgencySoon: '#e5930a',
      drlCompleted: '#16a361',
      drlMissing: '#ff7c47',
      scheduleFree: '#16a361',
      scheduleConflict: '#e5930a',
    },
  },
};

export const THEME_LIST: ThemeTokens[] = [
  THEMES.kqm,
  THEMES.lavender,
  THEMES.ecovia,
  THEMES.dark,
];

export function applyThemeTokens(themeId: KconTheme): void {
  if (typeof document === 'undefined') return;
  document.body.setAttribute('data-theme', themeId);
}
