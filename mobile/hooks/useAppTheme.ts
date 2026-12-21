import { useColorScheme } from 'react-native';
import { DARK_COLORS, LIGHT_COLORS, type ThemeColors } from '@/constants/theme';

export function useAppTheme(): { colors: ThemeColors; isDark: boolean } {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  return {
    colors: isDark ? DARK_COLORS : LIGHT_COLORS,
    isDark,
  };
}
