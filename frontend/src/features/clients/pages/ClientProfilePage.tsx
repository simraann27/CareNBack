import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Pencil, ShieldAlert, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { SignOutButton } from '@/features/auth/components/SignOutButton';
import { EmergencyContact } from '../components/EmergencyContact';
import { useAuth } from '@/features/auth/hooks/useAuth';
import {
  savePatientDetails,
  saveTravelPreferences,
  updateClientProfile,
} from '@/features/clients/api/clientPortal';
import { PortalPageHeader } from '@/features/clients/components/PortalPageHeader';
import {
  PortalErrorState,
  PortalLoadingState,
} from '@/features/clients/components/PortalStateCard';
import { useClientPortal } from '@/features/clients/context/ClientPortalContext';
import type { CareRecipientType } from '@/features/clients/types';

type PersonalFormState = {
  fullName: string;
  phone: string;
  countryCode: string;
};

type PatientFormState = {
  careRecipient: CareRecipientType | '';
  patientName: string;
  dateOfBirth: string;
  age: string;
  relationship: string;
};

type TravelFormState = {
  countryOfResidence: string;
  preferredLanguage: string;
  timeZone: string;
  travelPreferences: string;
};

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-[#D5CBB8] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#10222E] placeholder:text-[#7B8790] transition-colors focus:border-[#1F5E5B] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/15 dark:bg-[#0D1924] dark:text-[#F4EFE6] dark:placeholder:text-[#748796] dark:focus:border-[#4CA9A3]';

const COMMON_TIME_ZONES = [
  'America/New_York (EST/EDT)',
  'America/Chicago (CST/CDT)',
  'America/Denver (MST/MDT)',
  'America/Los_Angeles (PST/PDT)',
  'America/Anchorage (AKST/AKDT)',
  'Pacific/Honolulu (HST)',
  'Asia/Kolkata (IST)',
];

function displayText(value: string | null | undefined, fallback = 'Not provided') {
  return value && value.trim() ? value.trim() : fallback;
}

function displayCareRecipient(value: CareRecipientType | null | undefined) {
  if (value === 'self') return 'Self';
  if (value === 'family_member') return 'Family member';
  return 'Not provided';
}

function formatAgeOrDob(
  dob: string | null | undefined,
  age: number | null | undefined,
) {
  const parts: string[] = [];
  if (dob) parts.push(dob);
  if (typeof age === 'number') parts.push(`${age} years`);
  return parts.length > 0 ? parts.join(' · ') : 'Not provided';
}

export function ClientProfilePage() {
  const { session } = useAuth();
  const {
    profile,
    clientDetails,
    profileLoading,
    profileError,
    detailsError,
    reloadProfile,
    setProfile,
    setClientDetails,
  } = useClientPortal();

  const userId = session?.user.id ?? null;
  const email = session?.user.email ?? null;
  const hasClientDetailsRow = clientDetails !== null;

  // Section 1: Personal details state
  const [editingPersonal, setEditingPersonal] = useState(false);
  const [savingPersonal, setSavingPersonal] = useState(false);
  const [personalForm, setPersonalForm] = useState<PersonalFormState>({
    fullName: '',
    phone: '',
    countryCode: '',
  });
  const [personalError, setPersonalError] = useState<string | null>(null);
  const [personalSuccess, setPersonalSuccess] = useState<string | null>(null);

  // Section 2: Patient details state
  const [editingPatient, setEditingPatient] = useState(false);
  const [savingPatient, setSavingPatient] = useState(false);
  const [patientForm, setPatientForm] = useState<PatientFormState>({
    careRecipient: '',
    patientName: '',
    dateOfBirth: '',
    age: '',
    relationship: '',
  });
  const [patientError, setPatientError] = useState<string | null>(null);
  const [patientSuccess, setPatientSuccess] = useState<string | null>(null);

  // Section 3: Travel preferences state
  const [editingTravel, setEditingTravel] = useState(false);
  const [savingTravel, setSavingTravel] = useState(false);
  const [travelForm, setTravelForm] = useState<TravelFormState>({
    countryOfResidence: '',
    preferredLanguage: '',
    timeZone: '',
    travelPreferences: '',
  });
  const [travelError, setTravelError] = useState<string | null>(null);
  const [travelSuccess, setTravelSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!editingPersonal && profile) {
      setPersonalForm({
        fullName: profile.full_name ?? '',
        phone: profile.phone ?? '',
        countryCode: profile.country_code ?? '',
      });
    }
  }, [profile, editingPersonal]);

  useEffect(() => {
    if (!editingPatient) {
      setPatientForm({
        careRecipient: clientDetails?.care_recipient ?? '',
        patientName: clientDetails?.patient_name ?? '',
        dateOfBirth: clientDetails?.patient_date_of_birth ?? '',
        age:
          typeof clientDetails?.patient_age === 'number'
            ? String(clientDetails.patient_age)
            : '',
        relationship: clientDetails?.patient_relationship ?? '',
      });
    }
  }, [clientDetails, editingPatient]);

  useEffect(() => {
    if (!editingTravel) {
      setTravelForm({
        countryOfResidence: clientDetails?.country_of_residence ?? '',
        preferredLanguage: clientDetails?.preferred_language ?? '',
        timeZone: clientDetails?.time_zone ?? '',
        travelPreferences: clientDetails?.travel_preferences ?? '',
      });
    }
  }, [clientDetails, editingTravel]);

  // Personal handlers
  const startPersonalEdit = () => {
    setPersonalSuccess(null);
    setPersonalError(null);
    setPersonalForm({
      fullName: profile?.full_name ?? '',
      phone: profile?.phone ?? '',
      countryCode: profile?.country_code ?? '',
    });
    setEditingPersonal(true);
  };

  const cancelPersonalEdit = () => {
    setEditingPersonal(false);
    setPersonalError(null);
    setPersonalForm({
      fullName: profile?.full_name ?? '',
      phone: profile?.phone ?? '',
      countryCode: profile?.country_code ?? '',
    });
  };

  const handleSavePersonal = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPersonalSuccess(null);

    const trimmedName = personalForm.fullName.trim();
    if (trimmedName.length < 2) {
      setPersonalError('Full name must be at least 2 characters.');
      return;
    }

    const trimmedCountry = personalForm.countryCode.trim().toUpperCase();
    if (trimmedCountry && !/^[A-Z]{2}$/.test(trimmedCountry)) {
      setPersonalError(
        'Country must be a two-letter ISO code (for example, US or IN), or left blank.',
      );
      return;
    }

    const trimmedPhone = personalForm.phone.trim();
    if (trimmedPhone && !/^\+?[0-9().\s-]{6,24}$/.test(trimmedPhone)) {
      setPersonalError(
        'Enter a valid mobile number (6–24 digits/symbols) or leave it blank.',
      );
      return;
    }

    if (!userId) {
      setPersonalError('No authenticated user session found.');
      return;
    }

    setPersonalError(null);
    setSavingPersonal(true);
    try {
      const updated = await updateClientProfile(userId, {
        full_name: trimmedName,
        phone: trimmedPhone || null,
        country_code: trimmedCountry || null,
      });
      setProfile(updated);
      setEditingPersonal(false);
      setPersonalSuccess('Personal details saved.');
    } catch (error) {
      setPersonalError(
        error instanceof Error
          ? error.message
          : 'Could not save personal details.',
      );
    } finally {
      setSavingPersonal(false);
    }
  };

  // Patient handlers
  const startPatientEdit = () => {
    setPatientSuccess(null);
    setPatientError(null);
    setPatientForm({
      careRecipient: clientDetails?.care_recipient ?? '',
      patientName: clientDetails?.patient_name ?? '',
      dateOfBirth: clientDetails?.patient_date_of_birth ?? '',
      age:
        typeof clientDetails?.patient_age === 'number'
          ? String(clientDetails.patient_age)
          : '',
      relationship: clientDetails?.patient_relationship ?? '',
    });
    setEditingPatient(true);
  };

  const cancelPatientEdit = () => {
    setEditingPatient(false);
    setPatientError(null);
    setPatientForm({
      careRecipient: clientDetails?.care_recipient ?? '',
      patientName: clientDetails?.patient_name ?? '',
      dateOfBirth: clientDetails?.patient_date_of_birth ?? '',
      age:
        typeof clientDetails?.patient_age === 'number'
          ? String(clientDetails.patient_age)
          : '',
      relationship: clientDetails?.patient_relationship ?? '',
    });
  };

  const handleSavePatient = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPatientSuccess(null);

    if (
      patientForm.careRecipient !== 'self' &&
      patientForm.careRecipient !== 'family_member'
    ) {
      setPatientError(
        'Please select whether care is for yourself or a family member.',
      );
      return;
    }

    const trimmedPatientName = patientForm.patientName.trim();
    if (patientForm.careRecipient === 'family_member') {
      if (trimmedPatientName.length < 2) {
        setPatientError(
          'Patient name is required when registering care for a family member.',
        );
        return;
      }
      if (patientForm.relationship.trim().length < 2) {
        setPatientError(
          'Relationship to account holder is required for a family member.',
        );
        return;
      }
    } else if (trimmedPatientName && trimmedPatientName.length < 2) {
      setPatientError('Patient name must be at least 2 characters or left blank.');
      return;
    }

    const trimmedDob = patientForm.dateOfBirth.trim();
    if (trimmedDob) {
      const todayIso = new Date().toISOString().slice(0, 10);
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(trimmedDob) ||
        trimmedDob < '1900-01-01' ||
        trimmedDob > todayIso
      ) {
        setPatientError(
          'Date of birth must be a valid date between 1900-01-01 and today.',
        );
        return;
      }
    }

    let parsedAge: number | null = null;
    const trimmedAge = patientForm.age.trim();
    if (trimmedAge) {
      const numericAge = Number(trimmedAge);
      if (!Number.isInteger(numericAge) || numericAge < 0 || numericAge > 130) {
        setPatientError('Age must be a whole number between 0 and 130.');
        return;
      }
      parsedAge = numericAge;
    }

    const trimmedRel =
      patientForm.careRecipient === 'family_member'
        ? patientForm.relationship.trim()
        : null;

    if (!userId) {
      setPatientError('No authenticated user session found.');
      return;
    }

    setPatientError(null);
    setSavingPatient(true);
    try {
      const updated = await savePatientDetails(userId, hasClientDetailsRow, {
        care_recipient: patientForm.careRecipient,
        patient_name: trimmedPatientName || null,
        patient_date_of_birth: trimmedDob || null,
        patient_age: parsedAge,
        patient_relationship: trimmedRel,
      });
      setClientDetails(updated);
      setEditingPatient(false);
      setPatientSuccess('Patient details saved.');
    } catch (error) {
      setPatientError(
        error instanceof Error
          ? error.message
          : 'Could not save patient details.',
      );
    } finally {
      setSavingPatient(false);
    }
  };

  // Travel handlers
  const startTravelEdit = () => {
    setTravelSuccess(null);
    setTravelError(null);
    setTravelForm({
      countryOfResidence: clientDetails?.country_of_residence ?? '',
      preferredLanguage: clientDetails?.preferred_language ?? '',
      timeZone: clientDetails?.time_zone ?? '',
      travelPreferences: clientDetails?.travel_preferences ?? '',
    });
    setEditingTravel(true);
  };

  const cancelTravelEdit = () => {
    setEditingTravel(false);
    setTravelError(null);
    setTravelForm({
      countryOfResidence: clientDetails?.country_of_residence ?? '',
      preferredLanguage: clientDetails?.preferred_language ?? '',
      timeZone: clientDetails?.time_zone ?? '',
      travelPreferences: clientDetails?.travel_preferences ?? '',
    });
  };

  const handleSaveTravel = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTravelSuccess(null);

    const residence = travelForm.countryOfResidence.trim();
    const language = travelForm.preferredLanguage.trim();
    const timeZone = travelForm.timeZone.trim();
    const notes = travelForm.travelPreferences.trim();

    if (residence.length < 2 || residence.length > 100) {
      setTravelError(
        'Country of residence is required (2–100 characters).',
      );
      return;
    }

    if (language.length < 2 || language.length > 80) {
      setTravelError('Preferred language is required (2–80 characters).');
      return;
    }

    if (timeZone.length < 2 || timeZone.length > 80) {
      setTravelError('Time zone is required (2–80 characters).');
      return;
    }

    if (notes.length > 1000) {
      setTravelError('Travel preferences must be 1,000 characters or fewer.');
      return;
    }

    if (!userId) {
      setTravelError('No authenticated user session found.');
      return;
    }

    setTravelError(null);
    setSavingTravel(true);
    try {
      const updated = await saveTravelPreferences(userId, hasClientDetailsRow, {
        country_of_residence: residence,
        preferred_language: language,
        time_zone: timeZone,
        travel_preferences: notes || null,
      });
      setClientDetails(updated);
      setEditingTravel(false);
      setTravelSuccess('Travel preferences saved.');
    } catch (error) {
      setTravelError(
        error instanceof Error
          ? error.message
          : 'Could not save travel preferences.',
      );
    } finally {
      setSavingTravel(false);
    }
  };

  return (
    <div className="space-y-8">
      <PortalPageHeader
        eyebrow="Account Settings"
        title="Profile"
        action={<SignOutButton className="rounded-xl border border-current/25 px-4 py-3 text-sm font-medium" />}
        description="Manage your verified personal contact details, care recipient information, and travel preferences."
      />

      {profileLoading ? (
        <PortalLoadingState label="Loading your profile…" />
      ) : null}

      {profileError ? (
        <PortalErrorState
          message={profileError}
          onRetry={() => void reloadProfile()}
        />
      ) : null}

      {detailsError ? (
        <PortalErrorState
          message={detailsError}
          onRetry={() => void reloadProfile()}
        />
      ) : null}

      {!profileLoading && !profileError && !profile ? (
        <PortalErrorState
          message="We could not find your profile details right now."
          onRetry={() => void reloadProfile()}
        />
      ) : null}

      {!profileLoading && profile ? (
        <div className="space-y-6">
          {/* 1. Personal Details */}
          <section
            aria-labelledby="personal-details-heading"
            className="rounded-2xl border border-[#E4DCCE] bg-[#FDFBF7] p-6 shadow-xs sm:p-8 dark:border-white/10 dark:bg-[#13222F]"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E4DCCE] pb-4 dark:border-white/10">
              <div>
                <h2
                  id="personal-details-heading"
                  className="font-serif text-2xl font-medium text-[#10222E] dark:text-[#F4EFE6]"
                >
                  Personal details
                </h2>
                <p className="mt-1 text-xs text-[#4A5A65] dark:text-[#A9B7C2]">
                  Primary account holder contact details. Email is managed by
                  authentication.
                </p>
              </div>
              {!editingPersonal ? (
                <Button variant="secondary" size="sm" onClick={startPersonalEdit}>
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit Profile</span>
                </Button>
              ) : null}
            </div>

            {personalSuccess ? (
              <div
                role="status"
                className="mt-5 flex items-center gap-2.5 rounded-xl border border-[#1F5E5B]/35 bg-[#DCE7E4]/75 px-4 py-3 text-sm font-medium text-[#164644] dark:border-[#4CA9A3]/35 dark:bg-[#1F5E5B]/25 dark:text-[#96DDD8]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{personalSuccess}</span>
              </div>
            ) : null}

            {editingPersonal ? (
              <form
                onSubmit={handleSavePersonal}
                noValidate
                className="mt-6 space-y-5"
              >
                {personalError ? <PortalErrorState message={personalError} /> : null}

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="profile-full-name"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#E7E0D4]"
                    >
                      Full name{' '}
                      <span className="text-[#1F5E5B] dark:text-[#4CA9A3]">*</span>
                    </label>
                    <input
                      id="profile-full-name"
                      type="text"
                      required
                      minLength={2}
                      value={personalForm.fullName}
                      onChange={(e) =>
                        setPersonalForm((prev) => ({
                          ...prev,
                          fullName: e.target.value,
                        }))
                      }
                      disabled={savingPersonal}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profile-email"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#E7E0D4]"
                    >
                      Email
                    </label>
                    <input
                      id="profile-email"
                      type="email"
                      value={email ?? ''}
                      disabled
                      readOnly
                      className={INPUT_CLASS}
                    />
                    <p className="mt-1 text-[11px] text-[#657680] dark:text-[#A9B7C2]">
                      Account email cannot be edited here. Contact support if
                      you need to update your login email.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="profile-phone"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#E7E0D4]"
                    >
                      Mobile number
                    </label>
                    <input
                      id="profile-phone"
                      type="tel"
                      placeholder="+1 555 234 5678"
                      value={personalForm.phone}
                      onChange={(e) =>
                        setPersonalForm((prev) => ({
                          ...prev,
                          phone: e.target.value,
                        }))
                      }
                      disabled={savingPersonal}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profile-country"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#E7E0D4]"
                    >
                      Country (2-letter ISO code)
                    </label>
                    <input
                      id="profile-country"
                      type="text"
                      maxLength={2}
                      placeholder="US"
                      value={personalForm.countryCode}
                      onChange={(e) =>
                        setPersonalForm((prev) => ({
                          ...prev,
                          countryCode: e.target.value.toUpperCase(),
                        }))
                      }
                      disabled={savingPersonal}
                      className={INPUT_CLASS}
                    />
                    <p className="mt-1 text-[11px] text-[#657680] dark:text-[#A9B7C2]">
                      Two-letter ISO country code (for example, US, CA, GB, IN).
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={savingPersonal}
                  >
                    {savingPersonal ? 'Saving Changes…' : 'Save Changes'}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    disabled={savingPersonal}
                    onClick={cancelPersonalEdit}
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    <span>Cancel</span>
                  </Button>
                </div>
              </form>
            ) : (
              <dl className="mt-6 grid gap-6 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-[#657680] dark:text-[#A9B7C2]">
                    Full name
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium text-[#10222E] dark:text-[#F4EFE6]">
                    {displayText(profile.full_name)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-[#657680] dark:text-[#A9B7C2]">
                    Email
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium text-[#10222E] dark:text-[#F4EFE6]">
                    {displayText(email)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-[#657680] dark:text-[#A9B7C2]">
                    Mobile number
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium text-[#10222E] dark:text-[#F4EFE6]">
                    {displayText(profile.phone)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-[#657680] dark:text-[#A9B7C2]">
                    Country
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium text-[#10222E] dark:text-[#F4EFE6]">
                    {displayText(profile.country_code)}
                  </dd>
                </div>
              </dl>
            )}
          </section>

          {userId && <EmergencyContact userId={userId} />}

          {/* 2. Patient Details */}
          <section
            aria-labelledby="patient-details-heading"
            className="rounded-2xl border border-[#E4DCCE] bg-[#FDFBF7] p-6 shadow-xs sm:p-8 dark:border-white/10 dark:bg-[#13222F]"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E4DCCE] pb-4 dark:border-white/10">
              <div>
                <h2
                  id="patient-details-heading"
                  className="font-serif text-2xl font-medium text-[#10222E] dark:text-[#F4EFE6]"
                >
                  Patient details
                </h2>
                <p className="mt-1 text-xs text-[#4A5A65] dark:text-[#A9B7C2]">
                  Used when coordinating care for yourself or an accompanying
                  family member.
                </p>
              </div>
              {!editingPatient && !detailsError ? (
                <Button variant="secondary" size="sm" onClick={startPatientEdit}>
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit Profile</span>
                </Button>
              ) : null}
            </div>

            {patientSuccess ? (
              <div
                role="status"
                className="mt-5 flex items-center gap-2.5 rounded-xl border border-[#1F5E5B]/35 bg-[#DCE7E4]/75 px-4 py-3 text-sm font-medium text-[#164644] dark:border-[#4CA9A3]/35 dark:bg-[#1F5E5B]/25 dark:text-[#96DDD8]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{patientSuccess}</span>
              </div>
            ) : null}

            {editingPatient ? (
              <form
                onSubmit={handleSavePatient}
                noValidate
                className="mt-6 space-y-5"
              >
                {patientError ? <PortalErrorState message={patientError} /> : null}

                <fieldset>
                  <legend className="text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#E7E0D4]">
                    Care recipient{' '}
                    <span className="text-[#1F5E5B] dark:text-[#4CA9A3]">*</span>
                  </legend>
                  <div className="mt-2 grid gap-3 sm:grid-cols-2">
                    {[
                      { value: 'self', label: 'Self' },
                      { value: 'family_member', label: 'Family member' },
                    ].map((option) => (
                      <label
                        key={option.value}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm transition-colors ${
                          patientForm.careRecipient === option.value
                            ? 'border-[#1F5E5B] bg-[#DCE7E4]/55 font-medium text-[#10222E] dark:border-[#4CA9A3] dark:bg-[#1F5E5B]/30 dark:text-[#F4EFE6]'
                            : 'border-[#D5CBB8] bg-[#FAF7F2] text-[#4A5A65] dark:border-white/15 dark:bg-[#0D1924] dark:text-[#A9B7C2]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="careRecipient"
                          value={option.value}
                          checked={patientForm.careRecipient === option.value}
                          onChange={() =>
                            setPatientForm((prev) => ({
                              ...prev,
                              careRecipient: option.value as CareRecipientType,
                            }))
                          }
                          disabled={savingPatient}
                          className="accent-[#1F5E5B]"
                        />
                        <span>{option.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="patient-name"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#E7E0D4]"
                    >
                      Patient name{' '}
                      {patientForm.careRecipient === 'family_member' ? (
                        <span className="text-[#1F5E5B] dark:text-[#4CA9A3]">*</span>
                      ) : null}
                    </label>
                    <input
                      id="patient-name"
                      type="text"
                      placeholder={
                        patientForm.careRecipient === 'self'
                          ? 'Optional if same as account holder'
                          : 'Enter patient full name'
                      }
                      value={patientForm.patientName}
                      onChange={(e) =>
                        setPatientForm((prev) => ({
                          ...prev,
                          patientName: e.target.value,
                        }))
                      }
                      disabled={savingPatient}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="patient-relationship"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#E7E0D4]"
                    >
                      Relationship to account holder{' '}
                      {patientForm.careRecipient === 'family_member' ? (
                        <span className="text-[#1F5E5B] dark:text-[#4CA9A3]">*</span>
                      ) : null}
                    </label>
                    <input
                      id="patient-relationship"
                      type="text"
                      placeholder={
                        patientForm.careRecipient === 'family_member'
                          ? 'e.g., Mother, Spouse, Child'
                          : 'Not applicable for self'
                      }
                      value={
                        patientForm.careRecipient === 'self'
                          ? ''
                          : patientForm.relationship
                      }
                      onChange={(e) =>
                        setPatientForm((prev) => ({
                          ...prev,
                          relationship: e.target.value,
                        }))
                      }
                      disabled={
                        savingPatient || patientForm.careRecipient === 'self'
                      }
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="patient-dob"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#E7E0D4]"
                    >
                      Date of birth
                    </label>
                    <input
                      id="patient-dob"
                      type="date"
                      min="1900-01-01"
                      max={new Date().toISOString().slice(0, 10)}
                      value={patientForm.dateOfBirth}
                      onChange={(e) =>
                        setPatientForm((prev) => ({
                          ...prev,
                          dateOfBirth: e.target.value,
                        }))
                      }
                      disabled={savingPatient}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="patient-age"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#E7E0D4]"
                    >
                      Age (years)
                    </label>
                    <input
                      id="patient-age"
                      type="number"
                      min={0}
                      max={130}
                      step={1}
                      placeholder="Optional if date of birth is entered"
                      value={patientForm.age}
                      onChange={(e) =>
                        setPatientForm((prev) => ({
                          ...prev,
                          age: e.target.value,
                        }))
                      }
                      disabled={savingPatient}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={savingPatient}
                  >
                    {savingPatient ? 'Saving Changes…' : 'Save Changes'}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    disabled={savingPatient}
                    onClick={cancelPatientEdit}
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    <span>Cancel</span>
                  </Button>
                </div>
              </form>
            ) : (
              <dl className="mt-6 grid gap-6 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-[#657680] dark:text-[#A9B7C2]">
                    Care recipient
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium text-[#10222E] dark:text-[#F4EFE6]">
                    {displayCareRecipient(clientDetails?.care_recipient)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-[#657680] dark:text-[#A9B7C2]">
                    Patient name
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium text-[#10222E] dark:text-[#F4EFE6]">
                    {displayText(clientDetails?.patient_name)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-[#657680] dark:text-[#A9B7C2]">
                    Date of birth or age
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium text-[#10222E] dark:text-[#F4EFE6]">
                    {formatAgeOrDob(
                      clientDetails?.patient_date_of_birth,
                      clientDetails?.patient_age,
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-[#657680] dark:text-[#A9B7C2]">
                    Relationship to account holder
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium text-[#10222E] dark:text-[#F4EFE6]">
                    {clientDetails?.care_recipient === 'self'
                      ? 'Self'
                      : displayText(clientDetails?.patient_relationship)}
                  </dd>
                </div>
              </dl>
            )}
          </section>

          {/* 3. Travel Preferences */}
          <section
            aria-labelledby="travel-preferences-heading"
            className="rounded-2xl border border-[#E4DCCE] bg-[#FDFBF7] p-6 shadow-xs sm:p-8 dark:border-white/10 dark:bg-[#13222F]"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E4DCCE] pb-4 dark:border-white/10">
              <div>
                <h2
                  id="travel-preferences-heading"
                  className="font-serif text-2xl font-medium text-[#10222E] dark:text-[#F4EFE6]"
                >
                  Travel preferences
                </h2>
                <p className="mt-1 text-xs text-[#4A5A65] dark:text-[#A9B7C2]">
                  Helps concierges align outreach hours, language support, and
                  stay planning.
                </p>
              </div>
              {!editingTravel && !detailsError ? (
                <Button variant="secondary" size="sm" onClick={startTravelEdit}>
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit Profile</span>
                </Button>
              ) : null}
            </div>

            {travelSuccess ? (
              <div
                role="status"
                className="mt-5 flex items-center gap-2.5 rounded-xl border border-[#1F5E5B]/35 bg-[#DCE7E4]/75 px-4 py-3 text-sm font-medium text-[#164644] dark:border-[#4CA9A3]/35 dark:bg-[#1F5E5B]/25 dark:text-[#96DDD8]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{travelSuccess}</span>
              </div>
            ) : null}

            {editingTravel ? (
              <form
                onSubmit={handleSaveTravel}
                noValidate
                className="mt-6 space-y-5"
              >
                {travelError ? <PortalErrorState message={travelError} /> : null}

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="travel-residence"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#E7E0D4]"
                    >
                      Country of residence{' '}
                      <span className="text-[#1F5E5B] dark:text-[#4CA9A3]">*</span>
                    </label>
                    <input
                      id="travel-residence"
                      type="text"
                      required
                      placeholder="United States"
                      value={travelForm.countryOfResidence}
                      onChange={(e) =>
                        setTravelForm((prev) => ({
                          ...prev,
                          countryOfResidence: e.target.value,
                        }))
                      }
                      disabled={savingTravel}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="travel-language"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#E7E0D4]"
                    >
                      Preferred language{' '}
                      <span className="text-[#1F5E5B] dark:text-[#4CA9A3]">*</span>
                    </label>
                    <input
                      id="travel-language"
                      type="text"
                      required
                      placeholder="English"
                      value={travelForm.preferredLanguage}
                      onChange={(e) =>
                        setTravelForm((prev) => ({
                          ...prev,
                          preferredLanguage: e.target.value,
                        }))
                      }
                      disabled={savingTravel}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="travel-timezone"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#E7E0D4]"
                    >
                      Time zone{' '}
                      <span className="text-[#1F5E5B] dark:text-[#4CA9A3]">*</span>
                    </label>
                    <input
                      id="travel-timezone"
                      type="text"
                      list="client-timezone-suggestions"
                      required
                      placeholder="America/New_York (EST/EDT)"
                      value={travelForm.timeZone}
                      onChange={(e) =>
                        setTravelForm((prev) => ({
                          ...prev,
                          timeZone: e.target.value,
                        }))
                      }
                      disabled={savingTravel}
                      className={INPUT_CLASS}
                    />
                    <datalist id="client-timezone-suggestions">
                      {COMMON_TIME_ZONES.map((tz) => (
                        <option key={tz} value={tz} />
                      ))}
                    </datalist>
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="travel-notes"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#E7E0D4]"
                    >
                      Travel preferences
                    </label>
                    <textarea
                      id="travel-notes"
                      rows={3}
                      maxLength={1000}
                      placeholder="Optional non-medical preferences such as wheelchair assistance, companion seating, quiet hotel areas, or dietary preferences"
                      value={travelForm.travelPreferences}
                      onChange={(e) =>
                        setTravelForm((prev) => ({
                          ...prev,
                          travelPreferences: e.target.value,
                        }))
                      }
                      disabled={savingTravel}
                      className={INPUT_CLASS}
                    />
                    <p className="mt-1.5 flex items-start gap-1.5 text-[11px] text-[#657680] dark:text-[#A9B7C2]">
                      <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        Do not enter sensitive clinical diagnoses or upload
                        medical reports here; protected medical records belong
                        in Documents storage.
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={savingTravel}
                  >
                    {savingTravel ? 'Saving Changes…' : 'Save Changes'}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    disabled={savingTravel}
                    onClick={cancelTravelEdit}
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    <span>Cancel</span>
                  </Button>
                </div>
              </form>
            ) : (
              <dl className="mt-6 grid gap-6 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-[#657680] dark:text-[#A9B7C2]">
                    Country of residence
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium text-[#10222E] dark:text-[#F4EFE6]">
                    {displayText(clientDetails?.country_of_residence)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-[#657680] dark:text-[#A9B7C2]">
                    Preferred language
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium text-[#10222E] dark:text-[#F4EFE6]">
                    {displayText(clientDetails?.preferred_language)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-[#657680] dark:text-[#A9B7C2]">
                    Time zone
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium text-[#10222E] dark:text-[#F4EFE6]">
                    {displayText(clientDetails?.time_zone)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-[#657680] dark:text-[#A9B7C2]">
                    Travel preferences
                  </dt>
                  <dd className="mt-1.5 whitespace-pre-line text-sm font-medium text-[#10222E] dark:text-[#F4EFE6]">
                    {displayText(clientDetails?.travel_preferences)}
                  </dd>
                </div>
              </dl>
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
}
