import { Platform } from 'react-native';

export const colors = {
  // Medium / Substack / taste-skill Editorial Palette (92% neutral + 1 ink + 1 accent)
  bg: '#FAF9F6',
  surface: '#FFFFFF',
  surfaceElevated: '#F3F2EE',
  border: '#E6E4DD',
  textPrimary: '#191919',
  textSecondary: '#6B6B6B',
  textMuted: '#8E8E8A',

  // Subtle Editorial Zone Tints (Group 3 / Group 5 / Rules distinction)
  zoneClimateBg: '#F3F6F2',
  zoneClimateBorder: '#DCE3DA',
  zoneSafetyBg: '#FBF6F0',
  zoneSafetyBorder: '#EAE0D4',
  zoneRulesBg: '#F3F2EE',
  zoneRulesBorder: '#E1DFD7',

  // Primary ink & Editorial accents
  primary: '#191919',
  primaryDark: '#191919',
  accent: '#FF6719',
  accentBg: 'rgba(255, 103, 25, 0.09)',

  // Semantic IoT states
  success: '#1A8917',
  successBg: 'rgba(26, 137, 23, 0.08)',
  warning: '#D97706',
  warningBg: 'rgba(217, 119, 6, 0.10)',
  danger: '#C81E1E',
  dangerBg: 'rgba(200, 30, 30, 0.08)',
  infoBg: '#F3F2EE',
} as const;

export const typography = {
  serif: Platform.select({
    ios: 'Georgia',
    android: 'serif',
    web: 'Georgia, Cambria, "Times New Roman", serif',
    default: 'serif',
  }),
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 20,
  xl: 28,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  full: 999,
} as const;
