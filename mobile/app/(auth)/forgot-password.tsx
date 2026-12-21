import { useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { BrandHeader } from '@/components/BrandHeader';
import { Button } from '@/components/Button';
import { ScreenContainer } from '@/components/ScreenContainer';
import { StatusNotice } from '@/components/StatusNotice';
import { SurfaceCard } from '@/components/SurfaceCard';
import { TextField } from '@/components/TextField';
import { FONTS, SPACING } from '@/constants/theme';
import { requestPasswordReset } from '@/features/authentication/api';
import { authErrorMessage, validateEmail } from '@/features/authentication/validation';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuth } from '@/hooks/useAuth';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { isConfigured } = useAuth();

  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleReset() {
    const emailIssue = validateEmail(email);
    if (emailIssue) {
      setError(emailIssue);
      return;
    }

    setError(null);
    setSent(false);
    setBusy(true);
    try {
      const { error: resetError } = await requestPasswordReset(email);
      if (resetError) throw resetError;
      setSent(true);
    } catch (requestError) {
      setError(authErrorMessage(requestError));
    } finally {
      setBusy(false);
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
          Reset Password
        </Text>
        <Text style={[styles.subheading, { color: colors.textMuted }]}>
          Enter your email address and we will send instructions if an eligible
          account exists.
        </Text>
      </View>

      {!isConfigured ? (
        <StatusNotice
          kind="warning"
          title="Supabase credentials needed"
          message="Configure EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in mobile/.env.local to send reset emails."
        />
      ) : null}

      {error ? <StatusNotice kind="error" message={error} /> : null}
      {sent ? (
        <StatusNotice
          kind="success"
          title="Reset request submitted"
          message="If an account matches that email, check your inbox for password reset instructions."
        />
      ) : null}

      <SurfaceCard tone="paper">
        <TextField
          label="Email address"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChangeText={setEmail}
          editable={!busy && isConfigured}
        />

        <Button
          label="Send Reset Instructions"
          loading={busy}
          disabled={!isConfigured || busy}
          onPress={handleReset}
        />
      </SurfaceCard>

      <View style={styles.actions}>
        <Button
          label="Return to Sign In"
          variant="outline"
          onPress={() => router.replace('/(auth)/sign-in')}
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
  actions: {
    paddingTop: SPACING.xs,
  },
});
