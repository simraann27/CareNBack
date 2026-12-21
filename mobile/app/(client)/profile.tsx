import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { BrandHeader } from '@/components/BrandHeader';
import { Button } from '@/components/Button';
import { ScreenContainer } from '@/components/ScreenContainer';
import { StatusNotice } from '@/components/StatusNotice';
import { SurfaceCard } from '@/components/SurfaceCard';
import { TextField } from '@/components/TextField';
import { FONTS, SPACING } from '@/constants/theme';
import {
  fetchClientDetails,
  fetchClientProfile,
  updateClientProfile,
} from '@/features/clients/api';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuth } from '@/hooks/useAuth';
import type { ClientDetailsRecord } from '@/types/client';

export default function ClientProfileScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { session, signOut } = useAuth();
  const userId = session?.user.id;

  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [countryCode, setCountryCode] = useState('');
  const [savedSnapshot, setSavedSnapshot] = useState({
    fullName: '',
    phone: '',
    countryCode: '',
  });
  const [details, setDetails] = useState<ClientDetailsRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([fetchClientProfile(userId), fetchClientDetails(userId)])
      .then(([profile, clientDetails]) => {
        if (!active) return;
        const nextValues = {
          fullName: profile?.full_name ?? '',
          phone: profile?.phone ?? '',
          countryCode: profile?.country_code ?? '',
        };
        setFullName(nextValues.fullName);
        setPhone(nextValues.phone);
        setCountryCode(nextValues.countryCode);
        setSavedSnapshot(nextValues);
        setDetails(clientDetails);
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : 'Unable to load your profile.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  async function handleSave() {
    if (!userId) return;
    const trimmedName = fullName.trim();
    const trimmedCountry = countryCode.trim().toUpperCase();
    const trimmedPhone = phone.trim();

    if (trimmedName.length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (trimmedCountry && !/^[A-Z]{2}$/.test(trimmedCountry)) {
      setError('Country code must be a two-letter ISO code (e.g. US).');
      return;
    }
    if (trimmedPhone && !/^\+?[0-9().\s-]{6,24}$/.test(trimmedPhone)) {
      setError('Enter a valid international phone number or leave it blank.');
      return;
    }

    setError(null);
    setSuccess(null);
    setSaving(true);
    try {
      const updated = await updateClientProfile(userId, {
        full_name: trimmedName,
        phone: trimmedPhone || null,
        country_code: trimmedCountry || null,
      });
      const nextValues = {
        fullName: updated.full_name ?? '',
        phone: updated.phone ?? '',
        countryCode: updated.country_code ?? '',
      };
      setFullName(nextValues.fullName);
      setPhone(nextValues.phone);
      setCountryCode(nextValues.countryCode);
      setSavedSnapshot(nextValues);
      setEditing(false);
      setSuccess('Your profile details have been saved.');
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Could not update your profile.',
      );
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    setFullName(savedSnapshot.fullName);
    setPhone(savedSnapshot.phone);
    setCountryCode(savedSnapshot.countryCode);
    setEditing(false);
    setError(null);
  }

  async function handleSignOut() {
    setSigningOut(true);
    const signOutError = await signOut();
    setSigningOut(false);
    if (signOutError) {
      setError(signOutError);
      return;
    }
    router.replace('/');
  }

  return (
    <ScreenContainer scrollable keyboardAware>
      <BrandHeader compact subtitle="Account & coordination profile" />

      {loading ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textMuted }]}>
            Loading profile…
          </Text>
        </View>
      ) : null}

      {error ? <StatusNotice kind="error" message={error} /> : null}
      {success ? <StatusNotice kind="success" message={success} /> : null}

      {!loading ? (
        <>
          <SurfaceCard tone="paper">
            <View style={styles.cardHeader}>
              <Text
                style={[
                  styles.sectionTitle,
                  { color: colors.text, fontFamily: FONTS.serif },
                ]}
              >
                Personal Details
              </Text>
              {!editing ? (
                <Button
                  label="Edit"
                  variant="outline"
                  onPress={() => {
                    setSuccess(null);
                    setEditing(true);
                  }}
                  style={styles.smallBtn}
                />
              ) : null}
            </View>

            <Text style={[styles.emailLabel, { color: colors.textMuted }]}>
              Email: {session?.user.email ?? 'Not available'}
            </Text>

            <TextField
              label="Full name"
              value={fullName}
              onChangeText={setFullName}
              editable={editing && !saving}
            />
            <TextField
              label="Mobile / WhatsApp"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              placeholder="Not provided"
              editable={editing && !saving}
            />
            <TextField
              label="Country code"
              autoCapitalize="characters"
              maxLength={2}
              value={countryCode}
              onChangeText={setCountryCode}
              placeholder="US"
              editable={editing && !saving}
            />

            {editing ? (
              <View style={styles.actionRow}>
                <Button
                  label="Save Changes"
                  loading={saving}
                  onPress={handleSave}
                  style={styles.flexBtn}
                />
                <Button
                  label="Cancel"
                  variant="outline"
                  disabled={saving}
                  onPress={handleCancel}
                  style={styles.flexBtn}
                />
              </View>
            ) : null}
          </SurfaceCard>

          <SurfaceCard tone="sage">
            <Text
              style={[
                styles.sectionTitle,
                { color: colors.text, fontFamily: FONTS.serif },
              ]}
            >
              Patient & Travel Summary
            </Text>
            <View style={styles.summaryRows}>
              <Text style={[styles.summaryItem, { color: colors.text }]}>
                Care recipient:{' '}
                <Text style={{ color: colors.textMuted }}>
                  {details?.care_recipient === 'family_member'
                    ? 'Family member'
                    : details?.care_recipient === 'self'
                      ? 'Self'
                      : 'Not set yet'}
                </Text>
              </Text>
              <Text style={[styles.summaryItem, { color: colors.text }]}>
                Preferred language:{' '}
                <Text style={{ color: colors.textMuted }}>
                  {details?.preferred_language || 'Not set yet'}
                </Text>
              </Text>
              <Text style={[styles.summaryItem, { color: colors.text }]}>
                Time zone:{' '}
                <Text style={{ color: colors.textMuted }}>
                  {details?.time_zone || 'Not set yet'}
                </Text>
              </Text>
            </View>
          </SurfaceCard>

          <SurfaceCard tone="muted">
            <Button
              label="Sign Out"
              variant="outline"
              loading={signingOut}
              onPress={handleSignOut}
            />
          </SurfaceCard>
        </>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
  },
  loadingText: {
    fontSize: 13,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  smallBtn: {
    minHeight: 38,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  emailLabel: {
    fontSize: 13,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  flexBtn: {
    flex: 1,
  },
  summaryRows: {
    gap: 6,
  },
  summaryItem: {
    fontSize: 14,
    fontWeight: '600',
  },
});
