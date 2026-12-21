import { StyleSheet, Text, View } from 'react-native';
import { BrandHeader } from '@/components/BrandHeader';
import { EmptyStateCard } from '@/components/EmptyStateCard';
import { ScreenContainer } from '@/components/ScreenContainer';
import { SurfaceCard } from '@/components/SurfaceCard';
import { FONTS, SPACING } from '@/constants/theme';
import { HOW_IT_WORKS_STEPS } from '@/features/services/data';
import { useAppTheme } from '@/hooks/useAppTheme';

export default function ClientJourneyScreen() {
  const { colors } = useAppTheme();

  return (
    <ScreenContainer scrollable>
      <BrandHeader compact subtitle="Care journey & coordination status" />

      <EmptyStateCard
        icon="briefcase-outline"
        title="Awaiting case assignment"
        description="Your dedicated concierge and live itinerary will appear here once Care & Back reviews your care preferences and opens an active coordination plan."
      />

      <SurfaceCard tone="sage">
        <Text style={[styles.eyebrow, { color: colors.primary }]}>
          COORDINATION WORKFLOW
        </Text>
        <Text
          style={[
            styles.heading,
            { color: colors.text, fontFamily: FONTS.serif },
          ]}
        >
          What to Expect Next
        </Text>
        <View style={styles.steps}>
          {HOW_IT_WORKS_STEPS.map((item) => (
            <View key={item.step} style={styles.stepRow}>
              <View
                style={[styles.stepCircle, { backgroundColor: colors.primary }]}
              >
                <Text
                  style={[styles.stepText, { color: colors.primaryText }]}
                >
                  {item.step}
                </Text>
              </View>
              <View style={styles.stepBody}>
                <Text style={[styles.stepTitle, { color: colors.text }]}>
                  {item.title}
                </Text>
                <Text style={[styles.stepDesc, { color: colors.textMuted }]}>
                  {item.description}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </SurfaceCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  heading: {
    fontSize: 21,
    fontWeight: '700',
  },
  steps: {
    gap: SPACING.sm,
    marginTop: 4,
  },
  stepRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  stepCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    fontSize: 12,
    fontWeight: '700',
  },
  stepBody: {
    flex: 1,
    gap: 3,
  },
  stepTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  stepDesc: {
    fontSize: 13,
    lineHeight: 19,
  },
});
