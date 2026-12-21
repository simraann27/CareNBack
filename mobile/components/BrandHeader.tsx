import { Image, StyleSheet, Text, View } from 'react-native';
import { BRAND } from '@/constants/brand';
import { FONTS, RADII } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';

type BrandHeaderProps = {
  subtitle?: string;
  compact?: boolean;
};

export function BrandHeader({
  subtitle = BRAND.tagline,
  compact = false,
}: BrandHeaderProps) {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.container, compact && styles.compact]}>
      <Image
        source={require('@/assets/images/care-and-back-icon.webp')}
        style={[
          styles.icon,
          compact && styles.iconCompact,
          { borderColor: colors.border },
        ]}
        accessibilityLabel="Care and Back logo"
      />
      <View style={styles.textWrap}>
        <Text
          style={[
            styles.brandName,
            { color: colors.text, fontFamily: FONTS.serif },
          ]}
        >
          {BRAND.name}
        </Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          {subtitle}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  compact: {
    gap: 10,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  iconCompact: {
    width: 36,
    height: 36,
  },
  textWrap: {
    flex: 1,
  },
  brandName: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 1,
  },
});
