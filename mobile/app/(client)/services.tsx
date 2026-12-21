import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { BrandHeader } from '@/components/BrandHeader';
import { EmptyStateCard } from '@/components/EmptyStateCard';
import { ScreenContainer } from '@/components/ScreenContainer';
import { StatusNotice } from '@/components/StatusNotice';
import { SurfaceCard } from '@/components/SurfaceCard';
import { FONTS, SPACING } from '@/constants/theme';
import { fetchActiveServiceCategories } from '@/features/services/api';
import { SERVICE_CATEGORIES } from '@/features/services/data';
import { useAppTheme } from '@/hooks/useAppTheme';
import type { ServiceCategoryRecord } from '@/types/client';

export default function ClientServicesScreen() {
  const { colors } = useAppTheme();
  const [categories, setCategories] = useState<ServiceCategoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void fetchActiveServiceCategories()
      .then((rows) => {
        if (!active) return;
        setCategories(rows);
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : 'Unable to load available service categories.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <ScreenContainer scrollable>
      <BrandHeader compact subtitle="Requested & available coordination services" />

      <EmptyStateCard
        icon="medkit-outline"
        title="No service requests submitted"
        description="Your selected concierge services and itemized quote approvals will appear here once submitted for coordination."
      />

      <SurfaceCard tone="paper">
        <Text
          style={[
            styles.heading,
            { color: colors.text, fontFamily: FONTS.serif },
          ]}
        >
          Available Coordination Areas
        </Text>

        {loading ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.textMuted }]}>
              Loading categories…
            </Text>
          </View>
        ) : null}

        {error ? <StatusNotice kind="error" message={error} /> : null}

        {!loading && categories.length > 0 ? (
          <View style={styles.list}>
            {categories.map((category) => (
              <View
                key={category.id}
                style={[styles.row, { borderColor: colors.border }]}
              >
                <Text style={[styles.rowTitle, { color: colors.text }]}>
                  {category.name}
                </Text>
                {category.description ? (
                  <Text style={[styles.rowDesc, { color: colors.textMuted }]}>
                    {category.description}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>
        ) : null}

        {!loading && categories.length === 0 && !error ? (
          <View style={styles.list}>
            {SERVICE_CATEGORIES.map((category) => (
              <View
                key={category.id}
                style={[styles.row, { borderColor: colors.border }]}
              >
                <Text style={[styles.rowTitle, { color: colors.text }]}>
                  {category.title}
                </Text>
                <Text style={[styles.rowDesc, { color: colors.textMuted }]}>
                  {category.summary}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </SurfaceCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: {
    fontSize: 21,
    fontWeight: '700',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  loadingText: {
    fontSize: 13,
  },
  list: {
    gap: SPACING.sm,
    marginTop: 4,
  },
  row: {
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 4,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  rowDesc: {
    fontSize: 13,
    lineHeight: 19,
  },
});
