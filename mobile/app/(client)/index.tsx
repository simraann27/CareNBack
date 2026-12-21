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
  const { session, profile: authProfile } = useAuth();
  const userId = session?.user.id;

  const [snapshot, setSnapshot] = useState<ClientPortalSnapshot | null>(null);
  const [loading, setLoading] = useState(Boolean(userId));
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRefresh = useCallback(async () => {
    if (!userId) return;
    setRefreshing(true);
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
      setRefreshing(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    void fetchClientPortalSnapshot(userId)
      .then((result) => {
        if (active) {
          setSnapshot(result);
          setError(null);
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'Unable to load your account summary.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const activeProfile = snapshot?.profile ?? authProfile;
  const displayName =
    activeProfile?.full_name?.trim() ||
    session?.user.email ||
    'Client';

  const profileComplete = Boolean(
    activeProfile?.full_name && activeProfile?.country_code,
  );
  const detailsComplete = Boolean(
    snapshot?.details?.care_recipient ||
      snapshot?.details?.country_of_residence,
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
            onRefresh={() => void handleRefresh()}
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
            Manage your personal, patient, and travel preferences, monitor
            coordination readiness, and keep documents organized for your Care
            & Back concierge.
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
                  Profile Readiness
                </Text>
                <Text
                  style={[
                    styles.metricValue,
                    { color: colors.text, fontFamily: FONTS.serif },
                  ]}
                >
                  {profileComplete && detailsComplete
                    ? 'Complete'
                    : profileComplete
                      ? 'Basic Ready'
                      : 'Needs Details'}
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
              actionLabel={
                snapshot && snapshot.serviceCategoryCount > 0
                  ? `Explore ${snapshot.serviceCategoryCount} Active Categories`
                  : 'Explore Coordination Services'
              }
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
                  label="Update Profile & Travel Preferences"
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
    fontSize: 20,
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
