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
import { updatePassword } from '@/features/authentication/api';
import {
  authErrorMessage,
  MIN_PASSWORD_LENGTH,
  validatePassword,
} from '@/features/authentication/validation';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuth } from '@/hooks/useAuth';
import { resolveMobilePortalRoute } from '@/types/auth';

export default function ResetPasswordScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const {
    session,
    clearPasswordRecovery,
    roles,
    roleState,
    profileState,
  } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleUpdatePassword() {
    const issue = validatePassword(password);
    if (issue) {
      setError(issue);
      return;
    }
    if (password !== confirmation) {
      setError('Your passwords do not match.');
      return;
    }

    setError(null);
    setBusy(true);
    try {
      const { error: updateErr } = await updatePassword(password);
      if (updateErr) throw updateErr;
      clearPasswordRecovery();
      setSaved(true);
    } catch (requestError) {
      setError(authErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  function continueAfterReset() {
    if (profileState === 'ready' && roleState === 'ready') {
      const target = resolveMobilePortalRoute(roles);
      if (target) {
        router.replace(target);
        return;
      }
    }
    router.replace('/(auth)/sign-in');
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
          Set New Password
        </Text>
        <Text style={[styles.subheading, { color: colors.textMuted }]}>
          Choose a strong password for your Care & Back account.
        </Text>
      </View>

      {!session ? (
        <StatusNotice
          kind="warning"
          title="Recovery session required"
          message="Open the password reset link from your email to verify your recovery session before setting a new password."
        />
      ) : null}

      {error ? <StatusNotice kind="error" message={error} /> : null}
      {saved ? (
        <SurfaceCard tone="sage">
          <StatusNotice
            kind="success"
            title="Password updated"
            message="Your Care & Back password has been updated securely."
          />
          <Button label="Continue" onPress={continueAfterReset} />
        </SurfaceCard>
      ) : null}

      {!saved ? (
        <SurfaceCard tone="paper">
          <TextField
            label="New password"
            isPassword
            autoCapitalize="none"
            helperText={`Use at least ${MIN_PASSWORD_LENGTH} characters including a letter and a number.`}
            value={password}
            onChangeText={setPassword}
            editable={Boolean(session) && !busy}
          />
          <TextField
            label="Confirm new password"
            isPassword
            autoCapitalize="none"
            value={confirmation}
            onChangeText={setConfirmation}
            editable={Boolean(session) && !busy}
          />
          <Button
            label="Update Password"
            loading={busy}
            disabled={!session || busy}
            onPress={handleUpdatePassword}
          />
        </SurfaceCard>
      ) : null}

      <View style={styles.actions}>
        <Button
          label="Return to Sign In"
          variant="ghost"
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
