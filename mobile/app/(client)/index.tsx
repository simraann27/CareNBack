import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandHeader } from '@/components/BrandHeader';
import { Button } from '@/components/Button';
import { EmptyStateCard } from '@/components/EmptyStateCard';
import { StatusNotice } from '@/components/StatusNotice';
import { SurfaceCard } from '@/components/SurfaceCard';
import { FONTS, SPACING } from '@/constants/theme';
import { fetchClientPortalSnapshot } from '@/features/clients/api';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuth } from '@/hooks/useAuth';
import type { ClientPortalSnapshot } from '@/types/client';

export default function ClientOverviewScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { session } = useAuth();
  const userId = session?.user.id;

  const [snapshot, setSnapshot] = useState<ClientPortalSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSnapshot = useCallback(
    async (isRefresh = false) => {
      if (!userId) return;
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      try {
        const result = await fetchClientPortalSnapshot(userId);
        setSnapshot(result);
      } catch (loadError) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : 'Unable to load your account summary.',
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [userId],
  );

  useEffect(() => {
    void loadSnapshot(false);
  }, [loadSnapshot]);

  const displayName =
    snapshot?.profile?.full_name?.trim() ||
    (typeof session?.user.user_metadata?.full_name === 'string'
      ? session.user.user_metadata.full_name.trim()
      : '') ||
    session?.user.email ||
    'Client';

  const profileComplete = Boolean(
    snapshot?.profile?.full_name && snapshot?.profile?.country_code,
  );

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'left', 'right']}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadSnapshot(true)}
            tintColor={colors.primary}
          />
        }
      >
        <BrandHeader compact subtitle="Authenticated Client Portal" />

        <SurfaceCard tone="champagne">
          <Text style={[styles.eyebrow, { color: colors.primary }]}>
            CLIENT OVERVIEW
          </Text>
          <Text
            style={[
              styles.welcomeTitle,
              { color: colors.text, fontFamily: FONTS.serif },
            ]}
          >
            Welcome, {displayName}
          </Text>
          <Text style={[styles.welcomeCopy, { color: colors.textMuted }]}>
            Track your medical travel coordination, review active service
            categories, and keep your contact details ready for your Care & Back
            concierge.
          </Text>
        </SurfaceCard>

        {loading ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.textMuted }]}>
              Loading your portal summary…
            </Text>
          </View>
        ) : null}

        {error ? <StatusNotice kind="error" message={error} /> : null}

        {!loading && !error ? (
          <>
            <View style={styles.metricsRow}>
              <SurfaceCard tone="sage" style={styles.metricCard}>
                <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                  Profile Status
                </Text>
                <Text
                  style={[
                    styles.metricValue,
                    { color: colors.text, fontFamily: FONTS.serif },
                  ]}
                >
                  {profileComplete ? 'Ready' : 'Needs Details'}
                </Text>
              </SurfaceCard>

              <SurfaceCard tone="paper" style={styles.metricCard}>
                <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                  Uploaded Files
                </Text>
                <Text
                  style={[
                    styles.metricValue,
                    { color: colors.text, fontFamily: FONTS.serif },
                  ]}
                >
                  {snapshot?.documentCount ?? 0}
                </Text>
              </SurfaceCard>
            </View>

            <EmptyStateCard
              icon="compass-outline"
              title="No active care journey yet"
              description="Once you submit a service inquiry and an agency coordinator opens your case, your Delhi NCR milestones and coordinator assignment will appear here."
              actionLabel="View Journey Milestones"
              onAction={() => router.push('/(client)/journey')}
            />

            <EmptyStateCard
              icon="calendar-outline"
              title="No confirmed appointments yet"
              description="Doctor consultations, hospital scheduling, and local transport bookings are displayed only after confirmation."
              actionLabel="Explore Coordination Services"
              onAction={() => router.push('/(client)/services')}
            />

            <SurfaceCard tone="paper">
              <Text
                style={[
                  styles.sectionTitle,
                  { color: colors.text, fontFamily: FONTS.serif },
                ]}
              >
                Quick Actions
              </Text>
              <View style={styles.quickActions}>
                <Button
                  label="Review Personal Profile"
                  variant="outline"
                  onPress={() => router.push('/(client)/profile')}
                />
                <Button
                  label="Browse Service Categories"
                  variant="secondary"
                  onPress={() => router.push('/(client)/services')}
                />
              </View>
            </SurfaceCard>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    paddingBottom: 36,
    gap: SPACING.md,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  welcomeTitle: {
    fontSize: 25,
    lineHeight: 31,
    fontWeight: '700',
  },
  welcomeCopy: {
    fontSize: 14,
    lineHeight: 20,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  loadingText: {
    fontSize: 13,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  metricCard: {
    flex: 1,
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  metricValue: {
    fontSize: 22,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '700',
  },
  quickActions: {
    gap: 10,
  },
});
