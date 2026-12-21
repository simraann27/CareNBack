import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { BrandHeader } from '@/components/BrandHeader';
import { Button } from '@/components/Button';
import { ScreenContainer } from '@/components/ScreenContainer';
import { SurfaceCard } from '@/components/SurfaceCard';
import { FONTS, SPACING } from '@/constants/theme';
import { CONCIERGE_PLANS, PLAN_DISCLOSURES } from '@/features/services/data';
import { useAppTheme } from '@/hooks/useAppTheme';

export default function PublicPlansScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();

  return (
    <ScreenContainer scrollable>
      <BrandHeader compact subtitle="Concierge packages & transparent fees" />

      <View style={styles.headerBlock}>
        <Text
          style={[
            styles.heading,
            { color: colors.text, fontFamily: FONTS.serif },
          ]}
        >
          Choose the Support That Fits Your Journey
        </Text>
        <Text style={[styles.subheading, { color: colors.textMuted }]}>
          Every package represents the Care & Back agency coordination fee. Final
          itemized inclusions are approved by you before payment.
        </Text>
      </View>

      <View style={styles.cards}>
        {CONCIERGE_PLANS.map((plan) => (
          <SurfaceCard
            key={plan.id}
            tone={plan.highlighted ? 'champagne' : 'paper'}
            highlighted={plan.highlighted}
          >
            <View style={styles.planTop}>
              <Text
                style={[
                  styles.planName,
                  { color: colors.text, fontFamily: FONTS.serif },
                ]}
              >
                {plan.name}
              </Text>
              {plan.highlighted ? (
                <Text style={[styles.badge, { color: colors.primary }]}>
                  RECOMMENDED
                </Text>
              ) : null}
            </View>

            <Text
              style={[
                styles.price,
                { color: colors.primary, fontFamily: FONTS.serif },
              ]}
            >
              {plan.priceLabel}
            </Text>
            <Text style={[styles.caption, { color: colors.textMuted }]}>
              {plan.priceCaption}
            </Text>
            <Text style={[styles.summary, { color: colors.text }]}>
              {plan.summary}
            </Text>

            <View style={styles.inclusions}>
              {plan.inclusions.map((item) => (
                <Text key={item} style={[styles.inclusionItem, { color: colors.textMuted }]}>
                  • {item}
                </Text>
              ))}
            </View>

            {plan.footnote ? (
              <Text style={[styles.footnote, { color: colors.textMuted }]}>
                {plan.footnote}
              </Text>
            ) : null}

            <Button
              label="Discuss Your Plan"
              variant={plan.highlighted ? 'primary' : 'outline'}
              onPress={() => router.push('/(auth)/register')}
            />
          </SurfaceCard>
        ))}
      </View>

      <SurfaceCard tone="muted">
        <Text style={[styles.disclosureHeading, { color: colors.text }]}>
          Pricing & Coordination Disclosures
        </Text>
        {PLAN_DISCLOSURES.map((note) => (
          <Text key={note} style={[styles.disclosureText, { color: colors.textMuted }]}>
            • {note}
          </Text>
        ))}
      </SurfaceCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerBlock: {
    gap: 6,
  },
  heading: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700',
  },
  subheading: {
    fontSize: 14,
    lineHeight: 20,
  },
  cards: {
    gap: SPACING.md,
  },
  planTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  planName: {
    fontSize: 22,
    fontWeight: '700',
  },
  badge: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  price: {
    fontSize: 26,
    fontWeight: '700',
  },
  caption: {
    fontSize: 12,
  },
  summary: {
    fontSize: 14,
    lineHeight: 20,
  },
  inclusions: {
    gap: 4,
    marginVertical: 4,
  },
  inclusionItem: {
    fontSize: 13,
    lineHeight: 19,
  },
  footnote: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  disclosureHeading: {
    fontSize: 14,
    fontWeight: '700',
  },
  disclosureText: {
    fontSize: 12,
    lineHeight: 18,
  },
});
