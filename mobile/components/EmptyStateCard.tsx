import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { SurfaceCard } from '@/components/SurfaceCard';
import { FONTS } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';

type EmptyStateCardProps = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyStateCard({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateCardProps) {
  const { colors } = useAppTheme();

  return (
    <SurfaceCard tone="paper">
      <View style={styles.headerRow}>
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: colors.surfaceSage, borderColor: colors.border },
          ]}
        >
          <Ionicons name={icon} size={20} color={colors.primary} />
        </View>
        <View style={styles.textCol}>
          <Text
            style={[
              styles.title,
              { color: colors.text, fontFamily: FONTS.serif },
            ]}
          >
            {title}
          </Text>
          <Text style={[styles.description, { color: colors.textMuted }]}>
            {description}
          </Text>
        </View>
      </View>
      {actionLabel && onAction ? (
        <Button label={actionLabel} variant="outline" onPress={onAction} />
      ) : null}
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  description: {
    fontSize: 13,
    lineHeight: 19,
  },
});
