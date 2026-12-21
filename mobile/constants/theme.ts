import { Platform } from 'react-native';

export type ThemeColors = {
  background: string;
  backgroundSecondary: string;
  surface: string;
  surfaceMuted: string;
  surfaceSage: string;
  surfaceChampagne: string;
  text: string;
  textMuted: string;
  primary: string;
  primaryDark: string;
  primaryText: string;
  accentChampagne: string;
  border: string;
  borderStrong: string;
  navyDeep: string;
  dangerBg: string;
  dangerBorder: string;
  dangerText: string;
  successBg: string;
  successBorder: string;
  successText: string;
  warningBg: string;
  warningBorder: string;
  warningText: string;
  tabBarBg: string;
};

export const LIGHT_COLORS: ThemeColors = {
  background: '#FAF7F2',
  backgroundSecondary: '#F3EDE3',
  surface: '#FDFBF7',
  surfaceMuted: '#F3EDE3',
  surfaceSage: '#EEF4F1',
  surfaceChampagne: '#F5ECDC',
  text: '#10222E',
  textMuted: '#4A5A65',
  primary: '#1F5E5B',
  primaryDark: '#164644',
  primaryText: '#FAF7F2',
  accentChampagne: '#B58E4C',
  border: '#E4DCCE',
  borderStrong: '#D2C6B2',
  navyDeep: '#0E1C26',
  dangerBg: '#FCEFEF',
  dangerBorder: '#E4B8B8',
  dangerText: '#7F2323',
  successBg: '#ECF6F3',
  successBorder: '#B7DAD1',
  successText: '#144D49',
  warningBg: '#FAF3E4',
  warningBorder: '#E2CB9E',
  warningText: '#6F4E17',
  tabBarBg: '#FDFBF7',
};

export const DARK_COLORS: ThemeColors = {
  background: '#0B151D',
  backgroundSecondary: '#0E1C26',
  surface: '#11222F',
  surfaceMuted: '#162A39',
  surfaceSage: '#12262A',
  surfaceChampagne: '#201F1A',
  text: '#F4EFE6',
  textMuted: '#A9B7C2',
  primary: '#4CA9A3',
  primaryDark: '#3A8D87',
  primaryText: '#08131A',
  accentChampagne: '#D1AD6C',
  border: '#213544',
  borderStrong: '#2D4658',
  navyDeep: '#09131B',
  dangerBg: '#2B181B',
  dangerBorder: '#5C2C32',
  dangerText: '#F5B8BC',
  successBg: '#122B29',
  successBorder: '#245853',
  successText: '#9EE2DC',
  warningBg: '#272013',
  warningBorder: '#594725',
  warningText: '#E9CD95',
  tabBarBg: '#0E1C26',
};

export const FONTS = {
  serif: Platform.select({
    ios: 'Georgia',
    android: 'serif',
    default: 'Georgia',
  }),
  sans: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    default: 'System',
  }),
} as const;

export const SPACING = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
} as const;

export const RADII = {
  sm: 10,
  md: 16,
  lg: 22,
  pill: 999,
} as const;
