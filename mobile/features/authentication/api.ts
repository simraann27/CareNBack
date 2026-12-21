import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { mobileEnv } from '@/lib/env';
import { requireSupabase } from '@/lib/supabase';
import { isAppRole, type AppRole } from '@/types/auth';

WebBrowser.maybeCompleteAuthSession();

export type RegistrationInput = {
  fullName: string;
  email: string;
  password: string;
  countryCode: string;
  phone?: string;
};

function getMobileRedirectUrl(): string {
  return mobileEnv.authRedirectUrl || Linking.createURL('auth/callback');
}

export async function signInWithEmail(email: string, password: string) {
  const client = requireSupabase();
  return client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
}

export async function registerClient(input: RegistrationInput) {
  const client = requireSupabase();
  return client.auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      emailRedirectTo: getMobileRedirectUrl(),
      data: {
        full_name: input.fullName.trim(),
        country_code: input.countryCode.trim().toUpperCase(),
        phone: input.phone?.trim() || null,
      },
    },
  });
}

export async function requestPasswordReset(email: string) {
  const client = requireSupabase();
  return client.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: getMobileRedirectUrl(),
  });
}

export async function signInWithGoogleMobile(): Promise<{ cancelled: boolean }> {
  const client = requireSupabase();
  const redirectTo = getMobileRedirectUrl();

  const { data, error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: true,
    },
  });

  if (error) throw error;
  if (!data?.url) {
    throw new Error('Google sign-in URL was not returned.');
  }

  const authResult = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (authResult.type !== 'success' || !authResult.url) {
    return { cancelled: true };
  }

  const parsed = new URL(authResult.url);
  const query = parsed.searchParams;
  const fragment = new URLSearchParams(parsed.hash.replace(/^#/, ''));

  const oauthError = query.get('error_description') ?? fragment.get('error_description') ?? query.get('error') ?? fragment.get('error');
  if (oauthError) {
    throw new Error(oauthError);
  }

  const code = query.get('code');
  if (code) {
    const { error: exchangeError } = await client.auth.exchangeCodeForSession(code);
    if (exchangeError) throw exchangeError;
    return { cancelled: false };
  }

  const accessToken = fragment.get('access_token');
  const refreshToken = fragment.get('refresh_token');
  if (accessToken && refreshToken) {
    const { error: sessionError } = await client.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    if (sessionError) throw sessionError;
    return { cancelled: false };
  }

  throw new Error('No authentication session was returned by Google.');
}

export async function signOut() {
  const client = requireSupabase();
  return client.auth.signOut();
}

export async function fetchUserRoles(profileId: string): Promise<AppRole[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('user_roles')
    .select('role')
    .eq('profile_id', profileId);

  if (error) throw error;
  return (data ?? []).map((row) => row.role).filter(isAppRole);
}
