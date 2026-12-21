import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { BrandHeader } from '@/components/BrandHeader';
import { Button } from '@/components/Button';
import { ScreenContainer } from '@/components/ScreenContainer';
import { StatusNotice } from '@/components/StatusNotice';
import { SurfaceCard } from '@/components/SurfaceCard';
import { TextField } from '@/components/TextField';
import { FONTS, RADII, SPACING } from '@/constants/theme';
import {
  fetchClientDetails,
  fetchClientProfile,
  savePatientDetails,
  saveTravelPreferences,
  updateClientProfile,
} from '@/features/clients/api';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuth } from '@/hooks/useAuth';
import type { CareRecipientType } from '@/types/client';

type EditingSection = 'personal' | 'patient' | 'travel' | null;

export default function ClientProfileScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { session, refreshAccount, signOut } = useAuth();
  const userId = session?.user.id;

  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<EditingSection>(null);
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [hasClientDetailsRecord, setHasClientDetailsRecord] = useState(false);

  // Personal details (public.profiles)
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [countryCode, setCountryCode] = useState('');

  // Patient details (public.client_profiles)
  const [careRecipient, setCareRecipient] = useState<CareRecipientType>('self');
  const [patientName, setPatientName] = useState('');
  const [patientDob, setPatientDob] = useState('');
  const [patientAge, setPatientAge] = useState('');
  const [patientRelationship, setPatientRelationship] = useState('');

  // Travel preferences (public.client_profiles)
  const [countryOfResidence, setCountryOfResidence] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('');
  const [timeZone, setTimeZone] = useState('');
  const [travelPreferences, setTravelPreferences] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const applyLoadedProfile = useCallback(
    (
      profile: Awaited<ReturnType<typeof fetchClientProfile>>,
      clientDetails: Awaited<ReturnType<typeof fetchClientDetails>>,
    ) => {
      setFullName(profile?.full_name ?? '');
      setPhone(profile?.phone ?? '');
      setCountryCode(profile?.country_code ?? '');

      setHasClientDetailsRecord(Boolean(clientDetails));
      setCareRecipient(clientDetails?.care_recipient ?? 'self');
      setPatientName(clientDetails?.patient_name ?? '');
      setPatientDob(clientDetails?.patient_date_of_birth ?? '');
      setPatientAge(
        clientDetails?.patient_age !== null &&
          clientDetails?.patient_age !== undefined
          ? String(clientDetails.patient_age)
          : '',
      );
      setPatientRelationship(clientDetails?.patient_relationship ?? '');

      setCountryOfResidence(clientDetails?.country_of_residence ?? '');
      setPreferredLanguage(clientDetails?.preferred_language ?? '');
      setTimeZone(clientDetails?.time_zone ?? '');
      setTravelPreferences(clientDetails?.travel_preferences ?? '');
    },
    [],
  );

  const loadProfileData = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    try {
      const [profile, clientDetails] = await Promise.all([
        fetchClientProfile(userId),
        fetchClientDetails(userId),
      ]);
      applyLoadedProfile(profile, clientDetails);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Unable to load your profile.',
      );
    } finally {
      setLoading(false);
    }
  }, [userId, applyLoadedProfile]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    void Promise.all([fetchClientProfile(userId), fetchClientDetails(userId)])
      .then(([profile, clientDetails]) => {
        if (!active) return;
        applyLoadedProfile(profile, clientDetails);
        setError(null);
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
  }, [userId, applyLoadedProfile]);

  async function handleSavePersonal() {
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
      await updateClientProfile(userId, {
        full_name: trimmedName,
        phone: trimmedPhone || null,
        country_code: trimmedCountry || null,
      });
      refreshAccount();
      setEditing(null);
      setSuccess('Your personal details have been saved.');
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Could not update your personal details.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSavePatient() {
    if (!userId) return;
    const trimmedName = patientName.trim();
    const trimmedDob = patientDob.trim();
    const trimmedAge = patientAge.trim();
    const trimmedRel = patientRelationship.trim();

    if (careRecipient === 'family_member' && trimmedName.length < 2) {
      setError('Enter the family member patient name (at least 2 characters).');
      return;
    }
    if (trimmedName && (trimmedName.length < 2 || trimmedName.length > 120)) {
      setError('Patient name must be between 2 and 120 characters.');
      return;
    }
    if (trimmedDob && !/^\d{4}-\d{2}-\d{2}$/.test(trimmedDob)) {
      setError('Enter date of birth in YYYY-MM-DD format or leave blank.');
      return;
    }

    let parsedAge: number | null = null;
    if (trimmedAge) {
      const numericAge = Number.parseInt(trimmedAge, 10);
      if (!Number.isFinite(numericAge) || numericAge < 0 || numericAge > 130) {
        setError('Patient age must be between 0 and 130.');
        return;
      }
      parsedAge = numericAge;
    }

    if (trimmedRel && (trimmedRel.length < 2 || trimmedRel.length > 80)) {
      setError('Relationship must be between 2 and 80 characters.');
      return;
    }

    setError(null);
    setSuccess(null);
    setSaving(true);
    try {
      await savePatientDetails(userId, hasClientDetailsRecord, {
        care_recipient: careRecipient,
        patient_name: trimmedName || null,
        patient_date_of_birth: trimmedDob || null,
        patient_age: parsedAge,
        patient_relationship:
          careRecipient === 'self' ? 'Self' : trimmedRel || null,
      });
      setHasClientDetailsRecord(true);
      setEditing(null);
      setSuccess('Your patient details have been saved.');
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Could not save your patient details.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveTravel() {
    if (!userId) return;
    const trimmedResidence = countryOfResidence.trim();
    const trimmedLang = preferredLanguage.trim();
    const trimmedTz = timeZone.trim();
    const trimmedPrefs = travelPreferences.trim();

    if (trimmedResidence && trimmedResidence.length < 2) {
      setError('Country of residence must be at least 2 characters.');
      return;
    }
    if (trimmedLang && trimmedLang.length < 2) {
      setError('Preferred language must be at least 2 characters.');
      return;
    }
    if (trimmedTz && trimmedTz.length < 2) {
      setError('Time zone must be at least 2 characters.');
      return;
    }
    if (trimmedPrefs.length > 1000) {
      setError('Travel preferences must be 1000 characters or fewer.');
      return;
    }

    setError(null);
    setSuccess(null);
    setSaving(true);
    try {
      await saveTravelPreferences(userId, hasClientDetailsRecord, {
        country_of_residence: trimmedResidence || null,
        preferred_language: trimmedLang || null,
        time_zone: trimmedTz || null,
        travel_preferences: trimmedPrefs || null,
      });
      setHasClientDetailsRecord(true);
      setEditing(null);
      setSuccess('Your travel preferences have been saved.');
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Could not save your travel preferences.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleCancel() {
    setEditing(null);
    setError(null);
    await loadProfileData();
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
              {editing === null ? (
                <Button
                  label="Edit"
                  variant="outline"
                  onPress={() => {
                    setSuccess(null);
                    setError(null);
                    setEditing('personal');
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
              editable={editing === 'personal' && !saving}
            />
            <TextField
              label="Mobile / WhatsApp"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              placeholder="Not provided"
              editable={editing === 'personal' && !saving}
            />
            <TextField
              label="Country code"
              autoCapitalize="characters"
              maxLength={2}
              value={countryCode}
              onChangeText={setCountryCode}
              placeholder="US"
              editable={editing === 'personal' && !saving}
            />

            {editing === 'personal' ? (
              <View style={styles.actionRow}>
                <Button
                  label="Save"
                  loading={saving}
                  onPress={() => void handleSavePersonal()}
                  style={styles.flexBtn}
                />
                <Button
                  label="Cancel"
                  variant="outline"
                  disabled={saving}
                  onPress={() => void handleCancel()}
                  style={styles.flexBtn}
                />
              </View>
            ) : null}
          </SurfaceCard>

          <SurfaceCard tone="sage">
            <View style={styles.cardHeader}>
              <Text
                style={[
                  styles.sectionTitle,
                  { color: colors.text, fontFamily: FONTS.serif },
                ]}
              >
                Patient Details
              </Text>
              {editing === null ? (
                <Button
                  label="Edit"
                  variant="outline"
                  onPress={() => {
                    setSuccess(null);
                    setError(null);
                    setEditing('patient');
                  }}
                  style={styles.smallBtn}
                />
              ) : null}
            </View>

            <Text style={[styles.fieldLabel, { color: colors.text }]}>
              Care recipient
            </Text>
            <View style={styles.toggleRow}>
              {(['self', 'family_member'] as const).map((option) => {
                const selected = careRecipient === option;
                return (
                  <Pressable
                    key={option}
                    disabled={editing !== 'patient' || saving}
                    onPress={() => setCareRecipient(option)}
                    style={[
                      styles.choiceChip,
                      {
                        backgroundColor: selected
                          ? colors.primary
                          : colors.surface,
                        borderColor: selected
                          ? colors.primary
                          : colors.borderStrong,
                        opacity: editing !== 'patient' ? 0.85 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.choiceText,
                        {
                          color: selected ? colors.primaryText : colors.text,
                        },
                      ]}
                    >
                      {option === 'self' ? 'Myself' : 'Family member'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <TextField
              label="Patient name"
              value={patientName}
              onChangeText={setPatientName}
              placeholder={
                careRecipient === 'self'
                  ? 'Optional when care is for yourself'
                  : 'Required for family member'
              }
              editable={editing === 'patient' && !saving}
            />
            <TextField
              label="Date of birth (YYYY-MM-DD)"
              value={patientDob}
              onChangeText={setPatientDob}
              placeholder="1985-04-12"
              editable={editing === 'patient' && !saving}
            />
            <TextField
              label="Age"
              keyboardType="number-pad"
              value={patientAge}
              onChangeText={setPatientAge}
              placeholder="Optional"
              editable={editing === 'patient' && !saving}
            />
            {careRecipient === 'family_member' ? (
              <TextField
                label="Relationship to account holder"
                value={patientRelationship}
                onChangeText={setPatientRelationship}
                placeholder="Parent, Spouse, etc."
                editable={editing === 'patient' && !saving}
              />
            ) : null}

            {editing === 'patient' ? (
              <View style={styles.actionRow}>
                <Button
                  label="Save"
                  loading={saving}
                  onPress={() => void handleSavePatient()}
                  style={styles.flexBtn}
                />
                <Button
                  label="Cancel"
                  variant="outline"
                  disabled={saving}
                  onPress={() => void handleCancel()}
                  style={styles.flexBtn}
                />
              </View>
            ) : null}
          </SurfaceCard>

          <SurfaceCard tone="paper">
            <View style={styles.cardHeader}>
              <Text
                style={[
                  styles.sectionTitle,
                  { color: colors.text, fontFamily: FONTS.serif },
                ]}
              >
                Travel Preferences
              </Text>
              {editing === null ? (
                <Button
                  label="Edit"
                  variant="outline"
                  onPress={() => {
                    setSuccess(null);
                    setError(null);
                    setEditing('travel');
                  }}
                  style={styles.smallBtn}
                />
              ) : null}
            </View>

            <TextField
              label="Country of residence"
              value={countryOfResidence}
              onChangeText={setCountryOfResidence}
              placeholder="United States"
              editable={editing === 'travel' && !saving}
            />
            <TextField
              label="Preferred language"
              value={preferredLanguage}
              onChangeText={setPreferredLanguage}
              placeholder="English"
              editable={editing === 'travel' && !saving}
            />
            <TextField
              label="Time zone"
              value={timeZone}
              onChangeText={setTimeZone}
              placeholder="America/New_York"
              editable={editing === 'travel' && !saving}
            />
            <TextField
              label="Travel & accessibility notes"
              multiline
              numberOfLines={3}
              value={travelPreferences}
              onChangeText={setTravelPreferences}
              placeholder="Diet, mobility, companion, or stay preferences"
              editable={editing === 'travel' && !saving}
            />

            {editing === 'travel' ? (
              <View style={styles.actionRow}>
                <Button
                  label="Save"
                  loading={saving}
                  onPress={() => void handleSaveTravel()}
                  style={styles.flexBtn}
                />
                <Button
                  label="Cancel"
                  variant="outline"
                  disabled={saving}
                  onPress={() => void handleCancel()}
                  style={styles.flexBtn}
                />
              </View>
            ) : null}
          </SurfaceCard>

          <SurfaceCard tone="muted">
            <Button
              label="Sign Out"
              variant="outline"
              loading={signingOut}
              onPress={() => void handleSignOut()}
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
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 10,
  },
  choiceChip: {
    flex: 1,
    minHeight: 42,
    borderRadius: RADII.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  choiceText: {
    fontSize: 13,
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  flexBtn: {
    flex: 1,
  },
});
