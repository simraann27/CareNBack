import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BrandHeader } from '@/components/BrandHeader';
import { Button } from '@/components/Button';
import { ScreenContainer } from '@/components/ScreenContainer';
import { SurfaceCard } from '@/components/SurfaceCard';
import { BRAND } from '@/constants/brand';
import { FONTS, RADII, SPACING } from '@/constants/theme';
import { SERVICE_CATEGORIES } from '@/features/services/data';
import { useAppTheme } from '@/hooks/useAppTheme';

export default function PublicServicesScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const [selectedId, setSelectedId] = useState<string>('all');

  const visibleCategories =
    selectedId === 'all'
      ? SERVICE_CATEGORIES
      : SERVICE_CATEGORIES.filter((category) => category.id === selectedId);

  return (
    <ScreenContainer scrollable>
      <BrandHeader compact subtitle="Support at every step of your journey" />

      <View style={styles.headerBlock}>
        <Text
          style={[
            styles.heading,
            { color: colors.text, fontFamily: FONTS.serif },
          ]}
        >
          Concierge & Travel Services
        </Text>
        <Text style={[styles.subheading, { color: colors.textMuted }]}>
          Explore how Care & Back coordinates specialists, travel logistics, and
          local Delhi NCR support around your planned care.
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        <Pressable
          onPress={() => setSelectedId('all')}
          style={[
            styles.chip,
            {
              backgroundColor:
                selectedId === 'all' ? colors.primary : colors.surface,
              borderColor:
                selectedId === 'all' ? colors.primary : colors.borderStrong,
            },
          ]}
        >
          <Text
            style={[
              styles.chipText,
              {
                color: selectedId === 'all' ? colors.primaryText : colors.text,
              },
            ]}
          >
            All Categories
          </Text>
        </Pressable>

        {SERVICE_CATEGORIES.map((category) => {
          const active = selectedId === category.id;
          return (
            <Pressable
              key={category.id}
              onPress={() => setSelectedId(category.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.primary : colors.borderStrong,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: active ? colors.primaryText : colors.text },
                ]}
              >
                {category.code}. {category.title.split(' ')[0]}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.cards}>
        {visibleCategories.map((category) => (
          <SurfaceCard key={category.id} tone="paper">
            <Text style={[styles.codeLabel, { color: colors.accentChampagne }]}>
              CATEGORY {category.code}
            </Text>
            <Text
              style={[
                styles.cardTitle,
                { color: colors.text, fontFamily: FONTS.serif },
              ]}
            >
              {category.title}
            </Text>
            <Text style={[styles.cardSummary, { color: colors.textMuted }]}>
              {category.summary}
            </Text>
            <View style={styles.bulletList}>
              {category.items.map((item) => (
                <View key={item} style={styles.bulletRow}>
                  <Text style={[styles.bulletDot, { color: colors.primary }]}>
                    •
                  </Text>
                  <Text style={[styles.bulletText, { color: colors.text }]}>
                    {item}
                  </Text>
                </View>
              ))}
            </View>
          </SurfaceCard>
        ))}
      </View>

      <SurfaceCard tone="sage">
        <Text style={[styles.noticeText, { color: colors.textMuted }]}>
          {BRAND.nonClinicalNotice}
        </Text>
        <Button
          label="Sign In to Coordinate Services"
          onPress={() => router.push('/(auth)/sign-in')}
        />
      </SurfaceCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerBlock: {
    gap: 6,
  },
  heading: {
    fontSize: 25,
    fontWeight: '700',
  },
  subheading: {
    fontSize: 14,
    lineHeight: 20,
  },
  filterRow: {
    gap: 8,
    paddingVertical: 4,
  },
  chip: {
    borderRadius: RADII.pill,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  cards: {
    gap: SPACING.md,
  },
  codeLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  cardSummary: {
    fontSize: 13,
    lineHeight: 19,
  },
  bulletList: {
    gap: 5,
    marginTop: 4,
  },
  bulletRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
  },
  bulletDot: {
    fontSize: 14,
    lineHeight: 19,
  },
  bulletText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  noticeText: {
    fontSize: 12,
    lineHeight: 18,
  },
});
