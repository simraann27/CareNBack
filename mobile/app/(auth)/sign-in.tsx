import { useState } from 'react';
import { Link, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { BrandHeader } from '@/components/BrandHeader';
import { Button } from '@/components/Button';
import { ScreenContainer } from '@/components/ScreenContainer';
import { StatusNotice } from '@/components/StatusNotice';
import { SurfaceCard } from '@/components/SurfaceCard';
import { TextField } from '@/components/TextField';
import { FONTS, SPACING } from '@/constants/theme';
import { signInWithEmail, signInWithGoogleMobile } from '@/features/authentication/api';
import { authErrorMessage, validateEmail } from '@/features/authentication/validation';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuth } from '@/hooks/useAuth';

export default function SignInScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { isConfigured, session, roleState, roles, signOut } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState<'email' | 'google' | null>(null);
  const [error, setError] = useState<string | null>(null);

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
    setBusy('email');
    try {
      const { error: authError } = await signInWithEmail(email, password);
      if (authError) throw authError;
    } catch (requestError) {
      setError(authErrorMessage(requestError));
    } finally {
      setBusy(null);
    }
  }

  async function handleGoogleSignIn() {
    setError(null);
    setBusy('google');
    try {
      const { cancelled } = await signInWithGoogleMobile();
      if (cancelled) {
        setBusy(null);
      }
    } catch (requestError) {
      setError(authErrorMessage(requestError));
    } finally {
      setBusy(null);
    }
  }

  const missingClientRole =
    Boolean(session) && roleState === 'ready' && !roles.includes('client');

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

      {missingClientRole ? (
        <StatusNotice
          kind="error"
          title="Client portal access unavailable"
          message="This account is signed in, but does not carry the client role required for the mobile client portal."
        />
      ) : null}

      {error ? <StatusNotice kind="error" message={error} /> : null}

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

        <Button
          label="Continue with Google"
          variant="outline"
          loading={busy === 'google'}
          disabled={!isConfigured || busy !== null}
          onPress={handleGoogleSignIn}
        />

        {missingClientRole ? (
          <Button
            label="Sign Out Current Account"
            variant="secondary"
            onPress={() => void signOut()}
          />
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
