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
  resendSignupVerification,
  signInWithEmail,
  signInWithGoogleMobile,
} from '@/features/authentication/api';
import {
  authErrorMessage,
  validateEmail,
} from '@/features/authentication/validation';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuth } from '@/hooks/useAuth';
import { resolveMobilePortalRoute } from '@/types/auth';

export default function SignInScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const {
    isConfigured,
    session,
    sessionLoading,
    isPasswordRecovery,
    profileState,
    profileError,
    roles,
    roleState,
    roleError,
    refreshAccount,
    signOut,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState<'email' | 'google' | 'resend' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [emailUnverified, setEmailUnverified] = useState(false);
  const hasRedirectedRef = useRef(false);

  useEffect(() => {
    if (hasRedirectedRef.current || sessionLoading || !session) return;
    if (isPasswordRecovery) {
      hasRedirectedRef.current = true;
      router.replace('/(auth)/reset-password');
      return;
    }
    if (profileState !== 'ready' || roleState !== 'ready') return;

    const destination = resolveMobilePortalRoute(roles);
    if (!destination) return;

    hasRedirectedRef.current = true;
    router.replace(destination);
  }, [
    sessionLoading,
    session,
    isPasswordRecovery,
    profileState,
    roleState,
    roles,
    router,
  ]);

  async function handleEmailSignIn() {
    const emailIssue = validateEmail(email);
    if (emailIssue) {
      setError(emailIssue);
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }

    setError(null);
    setNotice(null);
    setEmailUnverified(false);
    setBusy('email');
    try {
      const { error: authError } = await signInWithEmail(email, password);
      if (authError) throw authError;
    } catch (requestError) {
      const message = authErrorMessage(requestError);
      setError(message);
      setEmailUnverified(message.toLowerCase().includes('not verified'));
    } finally {
      setBusy(null);
    }
  }

  async function handleResendVerification() {
    const emailIssue = validateEmail(email);
    if (emailIssue) {
      setError(emailIssue);
      return;
    }

    setError(null);
    setNotice(null);
    setBusy('resend');
    try {
      const { error: resendError } = await resendSignupVerification(email);
      if (resendError) throw resendError;
      setNotice('If this account requires verification, check your inbox for a new verification link.');
    } catch (requestError) {
      setError(authErrorMessage(requestError));
    } finally {
      setBusy(null);
    }
  }

  async function handleGoogleSignIn() {
    setError(null);
    setNotice(null);
    setEmailUnverified(false);
    setBusy('google');
    try {
      await signInWithGoogleMobile();
    } catch (requestError) {
      setError(authErrorMessage(requestError));
    } finally {
      setBusy(null);
    }
  }

  const missingProfile = Boolean(session) && profileState === 'missing';
  const missingRole =
    Boolean(session) &&
    profileState === 'ready' &&
    roleState === 'ready' &&
    !roles.length;
  const accountLookupError =
    Boolean(session) && (profileState === 'error' || roleState === 'error');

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
          Welcome Back
        </Text>
        <Text style={[styles.subheading, { color: colors.textMuted }]}>
          Sign in to access your Care & Back client portal and journey updates.
        </Text>
      </View>

      {!isConfigured ? (
        <StatusNotice
          kind="warning"
          title="Supabase credentials needed"
          message="Configure EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in mobile/.env.local to authenticate."
        />
      ) : null}

      {missingProfile ? (
        <StatusNotice
          kind="error"
          title="Account profile missing"
          message="Your authentication session succeeded, but your profile record is missing. Portal access cannot be granted."
        />
      ) : null}

      {missingRole ? (
        <StatusNotice
          kind="error"
          title="Application role missing"
          message="Your account does not have an assigned application role yet. Portal access is unavailable."
        />
      ) : null}

      {accountLookupError ? (
        <StatusNotice
          kind="error"
          message={
            profileError ??
            roleError ??
            'Could not verify your account profile and role.'
          }
        />
      ) : null}

      {error ? <StatusNotice kind="error" message={error} /> : null}
      {notice ? <StatusNotice kind="success" message={notice} /> : null}

      <SurfaceCard tone="paper">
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
          label="Password"
          isPassword
          autoCapitalize="none"
          autoComplete="password"
          placeholder="Enter your password"
          value={password}
          onChangeText={setPassword}
          editable={busy === null && isConfigured}
        />

        <Link
          href="/(auth)/forgot-password"
          style={[styles.inlineLink, { color: colors.primary }]}
        >
          Forgot your password?
        </Link>

        <Button
          label="Sign In"
          loading={busy === 'email'}
          disabled={!isConfigured || busy !== null}
          onPress={handleEmailSignIn}
        />

        {emailUnverified ? (
          <Button
            label="Resend Verification Email"
            variant="secondary"
            loading={busy === 'resend'}
            disabled={!isConfigured || busy !== null}
            onPress={handleResendVerification}
          />
        ) : null}

        <Button
          label="Continue with Google"
          variant="outline"
          loading={busy === 'google'}
          disabled={!isConfigured || busy !== null}
          onPress={handleGoogleSignIn}
        />

        {missingProfile || missingRole || accountLookupError ? (
          <View style={styles.recoveryActions}>
            <Button
              label="Retry Account Check"
              variant="secondary"
              onPress={refreshAccount}
            />
            <Button
              label="Sign Out Current Account"
              variant="outline"
              onPress={() => void signOut()}
            />
          </View>
        ) : null}
      </SurfaceCard>

      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: colors.textMuted }]}>
          New to Care & Back?{' '}
          <Link
            href="/(auth)/register"
            style={[styles.footerLink, { color: colors.primary }]}
          >
            Create an account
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
  inlineLink: {
    fontSize: 13,
    fontWeight: '600',
    alignSelf: 'flex-end',
    marginBottom: 4,
  },
  recoveryActions: {
    gap: 10,
    marginTop: 4,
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
