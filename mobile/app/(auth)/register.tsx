import { useEffect, useRef, useState } from 'react';
import { Link, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { BrandHeader } from '@/components/BrandHeader';
import { Button } from '@/components/Button';
import { ScreenContainer } from '@/components/ScreenContainer';
import { StatusNotice } from '@/components/StatusNotice';
import { SurfaceCard } from '@/components/SurfaceCard';
import { TextField } from '@/components/TextField';
import { FONTS, SPACING } from '@/constants/theme';
import {
  registerClient,
  resendSignupVerification,
} from '@/features/authentication/api';
import {
  authErrorMessage,
  MIN_PASSWORD_LENGTH,
  validateRegistrationInput,
} from '@/features/authentication/validation';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuth } from '@/hooks/useAuth';
import { resolveMobilePortalRoute } from '@/types/auth';

export default function RegisterScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const {
    isConfigured,
    session,
    sessionLoading,
    profileState,
    roles,
    roleState,
  } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState('US');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState<'register' | 'resend' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);
  const [resentMessage, setResentMessage] = useState<string | null>(null);
  const hasRedirectedRef = useRef(false);

  useEffect(() => {
    if (
      hasRedirectedRef.current ||
      sessionLoading ||
      !session ||
      profileState !== 'ready' ||
      roleState !== 'ready'
    ) {
      return;
    }

    const destination = resolveMobilePortalRoute(roles);
    if (!destination) return;

    hasRedirectedRef.current = true;
    router.replace(destination);
  }, [sessionLoading, session, profileState, roleState, roles, router]);

  async function handleRegister() {
    const issue = validateRegistrationInput({
      fullName,
      email,
      countryCode,
      phone,
      password,
      confirmation,
    });
    if (issue) {
      setError(issue);
      return;
    }

    setError(null);
    setVerificationSent(false);
    setResentMessage(null);
    setBusy('register');
    try {
      const { data, error: authError } = await registerClient({
        fullName,
        email,
        countryCode,
        phone,
        password,
      });
      if (authError) throw authError;

      if (!data.session) {
        setVerificationSent(true);
      }
    } catch (requestError) {
      setError(authErrorMessage(requestError));
    } finally {
      setBusy(null);
    }
  }

  async function handleResendVerification() {
    setError(null);
    setResentMessage(null);
    setBusy('resend');
    try {
      const { error: resendError } = await resendSignupVerification(email);
      if (resendError) throw resendError;
      setResentMessage('A new verification email has been requested. Please check your inbox.');
    } catch (requestError) {
      setError(authErrorMessage(requestError));
    } finally {
      setBusy(null);
    }
  }

  return (
    <ScreenContainer scrollable keyboardAware>
      <BrandHeader compact />

      <View style={styles.titleBlock}>
        <Text
          style={[
            styles.heading,
            { color: colors.text, fontFamily: FONTS.serif },
          ]}
        >
          Create Your Account
        </Text>
        <Text style={[styles.subheading, { color: colors.textMuted }]}>
          Register as a client to coordinate medical care and travel in Delhi
          NCR.
        </Text>
      </View>

      {!isConfigured ? (
        <StatusNotice
          kind="warning"
          title="Supabase credentials needed"
          message="Configure EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in mobile/.env.local to register."
        />
      ) : null}

      {error ? <StatusNotice kind="error" message={error} /> : null}

      {verificationSent ? (
        <SurfaceCard tone="sage">
          <StatusNotice
            kind="success"
            title="Check your email"
            message="We sent a confirmation link to your email address. Verify your email, then sign in to access your portal."
          />
          {resentMessage ? (
            <StatusNotice kind="info" message={resentMessage} />
          ) : null}
          <Button
            label="Resend Verification Email"
            variant="outline"
            loading={busy === 'resend'}
            disabled={busy !== null}
            onPress={handleResendVerification}
          />
          <Button
            label="Go to Sign In"
            onPress={() => router.replace('/(auth)/sign-in')}
          />
        </SurfaceCard>
      ) : null}

      <SurfaceCard tone="paper">
        <TextField
          label="Full name"
          autoComplete="name"
          placeholder="Jordan Taylor"
          value={fullName}
          onChangeText={setFullName}
          editable={busy === null && isConfigured}
        />
        <TextField
          label="Email address"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChangeText={setEmail}
          editable={busy === null && isConfigured}
        />
        <TextField
          label="Country code (ISO 2-letter)"
          autoCapitalize="characters"
          maxLength={2}
          placeholder="US"
          value={countryCode}
          onChangeText={setCountryCode}
          editable={busy === null && isConfigured}
        />
        <TextField
          label="Phone or WhatsApp (optional)"
          keyboardType="phone-pad"
          placeholder="+1 555 234 5678"
          value={phone}
          onChangeText={setPhone}
          editable={busy === null && isConfigured}
        />
        <TextField
          label="Password"
          isPassword
          autoCapitalize="none"
          helperText={`Use at least ${MIN_PASSWORD_LENGTH} characters including a letter and a number.`}
          value={password}
          onChangeText={setPassword}
          editable={busy === null && isConfigured}
        />
        <TextField
          label="Confirm password"
          isPassword
          autoCapitalize="none"
          value={confirmation}
          onChangeText={setConfirmation}
          editable={busy === null && isConfigured}
        />

        <Button
          label="Create Client Account"
          loading={busy === 'register'}
          disabled={!isConfigured || busy !== null}
          onPress={handleRegister}
        />
      </SurfaceCard>

      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: colors.textMuted }]}>
          Already registered?{' '}
          <Link
            href="/(auth)/sign-in"
            style={[styles.footerLink, { color: colors.primary }]}
          >
            Sign in
          </Link>
        </Text>
        <Button
          label="Back to Public Home"
          variant="ghost"
          onPress={() => router.replace('/(public)')}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  titleBlock: {
    gap: 6,
  },
  heading: {
    fontSize: 27,
    fontWeight: '700',
  },
  subheading: {
    fontSize: 14,
    lineHeight: 20,
  },
  footer: {
    alignItems: 'center',
    gap: SPACING.xs,
    paddingTop: 4,
  },
  footerText: {
    fontSize: 14,
  },
  footerLink: {
    fontWeight: '700',
  },
});
