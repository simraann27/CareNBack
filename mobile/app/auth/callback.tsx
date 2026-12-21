import { useEffect, useRef, useState } from 'react';
import * as Linking from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import { BrandHeader } from '@/components/BrandHeader';
import { Button } from '@/components/Button';
import { ScreenContainer } from '@/components/ScreenContainer';
import { StatusNotice } from '@/components/StatusNotice';
import { SurfaceCard } from '@/components/SurfaceCard';
import { FONTS } from '@/constants/theme';
import {
  exchangeAuthCallbackUrl,
  syncProfileFromMetadata,
} from '@/features/authentication/api';
import { authErrorMessage } from '@/features/authentication/validation';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuth } from '@/hooks/useAuth';
import { resolveMobilePortalRoute } from '@/types/auth';

export default function AuthCallbackScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    flow?: string;
    code?: string;
    token_hash?: string;
    type?: string;
    error?: string;
    error_description?: string;
  }>();
  const incomingUrl = Linking.useURL();
  const { colors } = useAppTheme();
  const {
    session,
    sessionLoading,
    sessionError,
    isPasswordRecovery,
    profileState,
    profileError,
    roles,
    roleState,
    roleError,
    refreshAccount,
    signOut,
  } = useAuth();

  const [exchangeDone, setExchangeDone] = useState(false);
  const [callbackError, setCallbackError] = useState<string | null>(null);
  const [flow, setFlow] = useState<'signup' | 'recovery' | 'oauth' | 'unknown'>(
    params.flow === 'recovery'
      ? 'recovery'
      : params.flow === 'signup'
        ? 'signup'
        : params.flow === 'google'
          ? 'oauth'
          : 'unknown',
  );
  const [syncReady, setSyncReady] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const exchangedUrlRef = useRef<string | null>(null);
  const syncedUserRef = useRef<string | null>(null);
  const hasRedirectedRef = useRef(false);

  useEffect(() => {
    let active = true;

    async function processCallbackUrl() {
      const candidateUrl =
        Platform.OS === 'web' && typeof window !== 'undefined'
          ? window.location.href
          : incomingUrl || (await Linking.getInitialURL());

      if (!candidateUrl) {
        if (params.error || params.error_description) {
          setCallbackError('Authentication was cancelled or could not be completed.');
        }
        if (active) setExchangeDone(true);
        return;
      }

      if (exchangedUrlRef.current === candidateUrl) {
        if (active) setExchangeDone(true);
        return;
      }
      exchangedUrlRef.current = candidateUrl;

      try {
        const outcome = await exchangeAuthCallbackUrl(candidateUrl);
        if (!active) return;
        if (outcome.flow !== 'unknown') setFlow(outcome.flow);
        if (outcome.errorMessage) {
          setCallbackError(outcome.errorMessage);
        }
      } catch (exchangeErr) {
        if (!active) return;
        setCallbackError(authErrorMessage(exchangeErr));
      } finally {
        if (active) setExchangeDone(true);
      }
    }

    void processCallbackUrl();
    return () => {
      active = false;
    };
  }, [incomingUrl, params.error, params.error_description]);

  useEffect(() => {
    const user = session?.user;
    if (!exchangeDone || sessionLoading || callbackError || !user) return;
    if (syncedUserRef.current === user.id) {
      setSyncReady(true);
      return;
    }

    let active = true;
    setSyncError(null);

    void syncProfileFromMetadata(user)
      .then(() => {
        syncedUserRef.current = user.id;
        if (!active) return;
        setSyncReady(true);
        refreshAccount();
      })
      .catch((err: unknown) => {
        if (!active) return;
        setSyncError(authErrorMessage(err));
      });

    return () => {
      active = false;
    };
  }, [exchangeDone, sessionLoading, callbackError, session?.user, refreshAccount]);

  useEffect(() => {
    if (
      hasRedirectedRef.current ||
      !exchangeDone ||
      callbackError ||
      sessionLoading ||
      sessionError ||
      !session ||
      !syncReady
    ) {
      return;
    }

    if (flow === 'recovery' || isPasswordRecovery) {
      hasRedirectedRef.current = true;
      router.replace('/(auth)/reset-password');
      return;
    }

    if (profileState !== 'ready' || roleState !== 'ready') {
      return;
    }

    const destination = resolveMobilePortalRoute(roles);
    if (!destination) return;

    hasRedirectedRef.current = true;
    router.replace(destination);
  }, [
    exchangeDone,
    callbackError,
    sessionLoading,
    sessionError,
    session,
    syncReady,
    flow,
    isPasswordRecovery,
    profileState,
    roleState,
    roles,
    router,
  ]);

  const busy =
    !exchangeDone ||
    sessionLoading ||
    (Boolean(session) &&
      !callbackError &&
      !syncError &&
      (!syncReady || profileState === 'loading' || roleState === 'loading'));

  return (
    <ScreenContainer scrollable>
      <BrandHeader compact subtitle="Completing secure authentication" />

      <SurfaceCard tone="paper">
        <Text
          style={[
            styles.heading,
            { color: colors.text, fontFamily: FONTS.serif },
          ]}
        >
          {flow === 'recovery'
            ? 'Password Reset Verification'
            : flow === 'signup'
              ? 'Email Verification'
              : 'Secure Sign-In'}
        </Text>

        {busy ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={[styles.statusCopy, { color: colors.textMuted }]}>
              Verifying your session, profile, and account permissions…
            </Text>
          </View>
        ) : null}

        {callbackError ? (
          <View style={styles.block}>
            <StatusNotice kind="error" message={callbackError} />
            <Button
              label="Return to Sign In"
              onPress={() => router.replace('/(auth)/sign-in')}
            />
          </View>
        ) : null}

        {!busy && !callbackError && sessionError ? (
          <View style={styles.block}>
            <StatusNotice kind="error" message={sessionError} />
            <Button
              label="Return to Sign In"
              onPress={() => router.replace('/(auth)/sign-in')}
            />
          </View>
        ) : null}

        {!busy && !callbackError && !sessionError && !session ? (
          <View style={styles.block}>
            <StatusNotice
              kind="error"
              message={
                flow === 'signup'
                  ? 'This verification link is invalid, expired, or did not create a session.'
                  : 'No active session was returned. Please sign in again.'
              }
            />
            <Button
              label="Return to Sign In"
              onPress={() => router.replace('/(auth)/sign-in')}
            />
          </View>
        ) : null}

        {!busy && !callbackError && session && syncError ? (
          <View style={styles.block}>
            <StatusNotice kind="error" message={syncError} />
            <Button label="Retry Account Sync" onPress={refreshAccount} />
            <Button
              label="Sign Out"
              variant="outline"
              onPress={() => void signOut()}
            />
          </View>
        ) : null}

        {!busy &&
        !callbackError &&
        session &&
        !syncError &&
        profileState === 'missing' ? (
          <View style={styles.block}>
            <StatusNotice
              kind="error"
              title="Profile unavailable"
              message="Your account profile could not be found. Protected portal access cannot be granted."
            />
            <Button label="Retry" onPress={refreshAccount} />
            <Button
              label="Sign Out"
              variant="outline"
              onPress={() => void signOut()}
            />
          </View>
        ) : null}

        {!busy &&
        !callbackError &&
        session &&
        !syncError &&
        (profileState === 'error' || roleState === 'error') ? (
          <View style={styles.block}>
            <StatusNotice
              kind="error"
              message={
                profileError ??
                roleError ??
                'Unable to load your profile and permissions.'
              }
            />
            <Button label="Retry" onPress={refreshAccount} />
            <Button
              label="Sign Out"
              variant="outline"
              onPress={() => void signOut()}
            />
          </View>
        ) : null}

        {!busy &&
        !callbackError &&
        session &&
        !syncError &&
        profileState === 'ready' &&
        roleState === 'ready' &&
        !roles.length ? (
          <View style={styles.block}>
            <StatusNotice
              kind="error"
              title="Application role missing"
              message="Your account has no active application role. Protected portal access is unavailable."
            />
            <Button label="Retry" onPress={refreshAccount} />
            <Button
              label="Sign Out"
              variant="outline"
              onPress={() => void signOut()}
            />
          </View>
        ) : null}
      </SurfaceCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: {
    fontSize: 22,
    fontWeight: '700',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  statusCopy: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  block: {
    gap: 12,
  },
});
