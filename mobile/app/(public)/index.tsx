import { useRouter } from 'expo-router';
import { Image, StyleSheet, Text, View } from 'react-native';
import { BrandHeader } from '@/components/BrandHeader';
import { Button } from '@/components/Button';
import { ScreenContainer } from '@/components/ScreenContainer';
import { SurfaceCard } from '@/components/SurfaceCard';
import { BRAND } from '@/constants/brand';
import { FONTS, RADII, SPACING } from '@/constants/theme';
import {
  HOW_IT_WORKS_STEPS,
  TRUST_PILLARS,
} from '@/features/services/data';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuth } from '@/hooks/useAuth';

export default function PublicHomeScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { session, roles } = useAuth();
  const isClientSignedIn = Boolean(session && roles.includes('client'));

  return (
    <ScreenContainer scrollable>
      <View style={styles.topBar}>
        <View style={styles.brandFlex}>
          <BrandHeader compact />
        </View>
        <Button
          label={isClientSignedIn ? 'Portal' : 'Sign In'}
          variant="outline"
          onPress={() =>
            router.push(isClientSignedIn ? '/(client)' : '/(auth)/sign-in')
          }
          style={styles.topCta}
        />
      </View>

      <SurfaceCard tone="paper" style={styles.heroCard}>
        <Image
          source={require('@/assets/images/hero-consultation-640.webp')}
          style={styles.heroImage}
          resizeMode="cover"
          accessibilityLabel="Healthcare consultation environment in Delhi NCR"
        />
        <Text style={[styles.eyebrow, { color: colors.primary }]}>
          PRIVATE MEDICAL TRAVEL CONCIERGE · DELHI NCR
        </Text>
        <Text
          style={[
            styles.heroTitle,
            { color: colors.text, fontFamily: FONTS.serif },
          ]}
        >
          {BRAND.heroHeadline}
        </Text>
        <Text style={[styles.heroCopy, { color: colors.textMuted }]}>
          {BRAND.heroSubtitle}
        </Text>

        <View style={styles.heroCtas}>
          <Button
            label={
              isClientSignedIn ? 'Open Client Dashboard' : 'Plan Your Journey'
            }
            onPress={() =>
              router.push(isClientSignedIn ? '/(client)' : '/(auth)/register')
            }
          />
          <Button
            label="Explore Our Services"
            variant="outline"
            onPress={() => router.push('/(public)/services')}
          />
        </View>
      </SurfaceCard>

      <SurfaceCard tone="sage">
        <Text style={[styles.sectionEyebrow, { color: colors.primary }]}>
          WHY CARE & BACK
        </Text>
        <Text
          style={[
            styles.sectionHeading,
            { color: colors.text, fontFamily: FONTS.serif },
          ]}
        >
          More Than Travel. A Coordinated Care Journey.
        </Text>
        <View style={styles.stackList}>
          {TRUST_PILLARS.map((pillar) => (
            <View
              key={pillar.id}
              style={[styles.pillarRow, { borderColor: colors.border }]}
            >
              <Text style={[styles.pillarNum, { color: colors.accentChampagne }]}>
                {pillar.number}
              </Text>
              <View style={styles.pillarBody}>
                <Text style={[styles.pillarTitle, { color: colors.text }]}>
                  {pillar.title}
                </Text>
                <Text style={[styles.pillarDesc, { color: colors.textMuted }]}>
                  {pillar.description}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </SurfaceCard>

      <SurfaceCard tone="champagne">
        <Text style={[styles.sectionEyebrow, { color: colors.primary }]}>
          HOW IT WORKS
        </Text>
        <Text
          style={[
            styles.sectionHeading,
            { color: colors.text, fontFamily: FONTS.serif },
          ]}
        >
          Your Journey, Clearly Coordinated.
        </Text>
        <View style={styles.stackList}>
          {HOW_IT_WORKS_STEPS.map((item) => (
            <View key={item.step} style={styles.stepRow}>
              <View
                style={[styles.stepBadge, { backgroundColor: colors.primary }]}
              >
                <Text style={[styles.stepBadgeText, { color: colors.primaryText }]}>
                  {item.step}
                </Text>
              </View>
              <View style={styles.pillarBody}>
                <Text style={[styles.pillarTitle, { color: colors.text }]}>
                  {item.title}
                </Text>
                <Text style={[styles.pillarDesc, { color: colors.textMuted }]}>
                  {item.description}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </SurfaceCard>

      <SurfaceCard tone="muted">
        <Text style={[styles.noticeText, { color: colors.textMuted }]}>
          {BRAND.nonClinicalNotice}
        </Text>
      </SurfaceCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  brandFlex: {
    flex: 1,
  },
  topCta: {
    minHeight: 40,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  heroCard: {
    gap: 12,
  },
  heroImage: {
    width: '100%',
    height: 184,
    borderRadius: RADII.sm,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  heroTitle: {
    fontSize: 25,
    lineHeight: 31,
    fontWeight: '700',
  },
  heroCopy: {
    fontSize: 14,
    lineHeight: 21,
  },
  heroCtas: {
    gap: 10,
    marginTop: 4,
  },
  sectionEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  sectionHeading: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
  },
  stackList: {
    gap: SPACING.sm,
    marginTop: 4,
  },
  pillarRow: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  pillarNum: {
    fontSize: 14,
    fontWeight: '700',
    width: 24,
  },
  pillarBody: {
    flex: 1,
    gap: 3,
  },
  pillarTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  pillarDesc: {
    fontSize: 13,
    lineHeight: 19,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingTop: 6,
  },
  stepBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  noticeText: {
    fontSize: 12,
    lineHeight: 18,
  },
});
