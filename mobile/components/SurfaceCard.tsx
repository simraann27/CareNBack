import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { RADII, SPACING } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';

type SurfaceTone = 'paper' | 'sage' | 'champagne' | 'muted';

type SurfaceCardProps = {
  children: ReactNode;
  tone?: SurfaceTone;
  highlighted?: boolean;
  style?: ViewStyle;
};

export function SurfaceCard({
  children,
  tone = 'paper',
  highlighted = false,
  style,
}: SurfaceCardProps) {
  const { colors } = useAppTheme();

  const backgroundColor = (() => {
    switch (tone) {
      case 'sage':
        return colors.surfaceSage;
      case 'champagne':
        return colors.surfaceChampagne;
      case 'muted':
        return colors.surfaceMuted;
      case 'paper':
      default:
        return colors.surface;
    }
  })();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor,
          borderColor: highlighted ? colors.primary : colors.border,
          borderWidth: highlighted ? 1.5 : 1,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADII.md,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
});
