import { Redirect, useRouter } from 'expo-router';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { ScreenContainer } from '@/components/ScreenContainer';
import { StatusNotice } from '@/components/StatusNotice';
import { SurfaceCard } from '@/components/SurfaceCard';
import { BRAND } from '@/constants/brand';
import { FONTS, RADII, SPACING } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuth } from '@/hooks/useAuth';
import { resolveMobilePortalRoute } from '@/types/auth';

export default function WelcomeScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const {
    isConfigured,
    session,
    sessionLoading,
    isPasswordRecovery,
    profileState,
    roles,
    roleState,
  } = useAuth();

  if (!sessionLoading && session) {
    if (isPasswordRecovery) {
      return <Redirect href="/(auth)/reset-password" />;
    }
    if (profileState === 'ready' && roleState === 'ready') {
      const target = resolveMobilePortalRoute(roles);
      if (target) {
        return <Redirect href={target} />;
      }
    }
  }

  return (
    <ScreenContainer scrollable>
      <View style={styles.heroWrap}>
        <View style={styles.logoBlock}>
          <Image
            source={require('@/assets/images/care-and-back-icon.webp')}
            style={[styles.logoIcon, { borderColor: colors.border }]}
            accessibilityLabel="Care and Back emblem"
          />
          <Text
            style={[
              styles.brandWordmark,
              { color: colors.text, fontFamily: FONTS.serif },
            ]}
          >
            {BRAND.name}
          </Text>
          <Text style={[styles.tagline, { color: colors.primary }]}>
            {BRAND.tagline}
          </Text>
        </View>

        <SurfaceCard tone="champagne" style={styles.welcomeCard}>
          <Text
            style={[
              styles.headline,
              { color: colors.text, fontFamily: FONTS.serif },
            ]}
          >
            {BRAND.heroHeadline}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            {BRAND.heroSubtitle}
          </Text>
        </SurfaceCard>

        {sessionLoading ||
        (session && (profileState === 'loading' || roleState === 'loading')) ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.textMuted }]}>
              Checking your secure session…
            </Text>
          </View>
        ) : null}

        {!isConfigured ? (
          <StatusNotice
            kind="warning"
            title="Supabase environment pending"
            message="Explore Care & Back public overview now. Copy mobile/.env.example to mobile/.env.local with your Supabase credentials to enable sign-in and portal sync."
          />
        ) : null}

        <View style={styles.actions}>
          <Button
            label="Explore Care & Back"
            onPress={() => router.push('/(public)')}
          />
          <Button
            label="Sign In to Client Portal"
            variant="outline"
            onPress={() => router.push('/(auth)/sign-in')}
          />
          <Button
            label="Create Client Account"
            variant="secondary"
            onPress={() => router.push('/(auth)/register')}
          />
        </View>

        <Text style={[styles.disclaimer, { color: colors.textMuted }]}>
          {BRAND.nonClinicalNotice}
        </Text>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heroWrap: {
    gap: SPACING.lg,
    paddingTop: 12,
  },
  logoBlock: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  logoIcon: {
    width: 72,
    height: 72,
    borderRadius: RADII.md,
    borderWidth: 1,
  },
  brandWordmark: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: 1.4,
    marginTop: 4,
  },
  tagline: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  welcomeCard: {
    gap: 10,
  },
  headline: {
    fontSize: 26,
    lineHeight: 33,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
  },
  actions: {
    gap: 12,
  },
  disclaimer: {
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
});
