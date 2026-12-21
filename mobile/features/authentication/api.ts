import type { EmailOtpType, User } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { mobileEnv } from '@/lib/env';
import { requireSupabase } from '@/lib/supabase';
import { isAppRole, type AppRole } from '@/types/auth';
import type { ClientProfileRecord } from '@/types/client';

WebBrowser.maybeCompleteAuthSession();

export type RegistrationInput = {
  fullName: string;
  email: string;
  password: string;
  countryCode: string;
  phone?: string;
};

export type CallbackOutcome = {
  flow: 'signup' | 'recovery' | 'oauth' | 'unknown';
  errorMessage?: string;
};

function getMobileRedirectUrl(query?: string): string {
  const base = mobileEnv.authRedirectUrl || Linking.createURL('auth/callback');
  if (!query) return base;
  const separator = base.includes('?') ? '&' : '?';
  return `${base}${separator}${query}`;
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
  // Role is never passed in signup metadata; backend trigger assigns 'client'.
  return client.auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      emailRedirectTo: getMobileRedirectUrl('flow=signup'),
      data: {
        full_name: input.fullName.trim(),
        country_code: input.countryCode.trim().toUpperCase(),
        phone: input.phone?.trim() || null,
      },
    },
  });
}

export async function resendSignupVerification(email: string) {
  const client = requireSupabase();
  return client.auth.resend({
    type: 'signup',
    email: email.trim(),
    options: {
      emailRedirectTo: getMobileRedirectUrl('flow=signup'),
    },
  });
}

export async function requestPasswordReset(email: string) {
  const client = requireSupabase();
  return client.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: getMobileRedirectUrl('flow=recovery'),
  });
}

export async function updatePassword(password: string) {
  const client = requireSupabase();
  return client.auth.updateUser({ password });
}

export async function exchangeAuthCallbackUrl(rawUrl: string): Promise<CallbackOutcome> {
  const client = requireSupabase();
  const parsed = new URL(rawUrl);
  const query = parsed.searchParams;
  const fragment = new URLSearchParams(parsed.hash.replace(/^#/, ''));

  const flowParam = query.get('flow') ?? fragment.get('type');
  const flow: CallbackOutcome['flow'] =
    flowParam === 'recovery'
      ? 'recovery'
      : flowParam === 'signup'
        ? 'signup'
        : flowParam === 'google'
          ? 'oauth'
          : 'unknown';

  const errorCode = query.get('error_code') ?? fragment.get('error_code') ?? query.get('error') ?? fragment.get('error');
  const errorDesc = query.get('error_description') ?? fragment.get('error_description');
  if (errorCode || errorDesc) {
    const combined = `${errorCode ?? ''} ${errorDesc ?? ''}`.toLowerCase();
    if (combined.includes('access_denied') || combined.includes('cancel')) {
      return { flow, errorMessage: 'Sign-in was cancelled before completion.' };
    }
    if (combined.includes('expired') || combined.includes('otp_expired')) {
      return { flow, errorMessage: 'This verification or reset link has expired. Request a new email.' };
    }
    return { flow, errorMessage: 'Authentication callback could not be completed.' };
  }

  const code = query.get('code');
  if (code) {
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (error) throw error;
    return { flow };
  }

  const tokenHash = query.get('token_hash');
  const otpType = query.get('type');
  if (tokenHash && otpType) {
    const { error } = await client.auth.verifyOtp({
      token_hash: tokenHash,
      type: otpType as EmailOtpType,
    });
    if (error) throw error;
    return { flow: otpType === 'recovery' ? 'recovery' : flow };
  }

  const accessToken = fragment.get('access_token');
  const refreshToken = fragment.get('refresh_token');
  if (accessToken && refreshToken) {
    const { error } = await client.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    if (error) throw error;
    return { flow };
  }

  return { flow };
}

export async function signInWithGoogleMobile(): Promise<{ cancelled: boolean }> {
  const client = requireSupabase();
  const redirectTo = getMobileRedirectUrl('flow=google');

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

  const outcome = await exchangeAuthCallbackUrl(authResult.url);
  if (outcome.errorMessage) {
    throw new Error(outcome.errorMessage);
  }
  return { cancelled: false };
}

export async function signOut() {
  const client = requireSupabase();
  return client.auth.signOut();
}

export async function fetchUserProfile(
  profileId: string,
): Promise<ClientProfileRecord | null> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('profiles')
    .select('id, full_name, phone, country_code, created_at, updated_at')
    .eq('id', profileId)
    .maybeSingle();

  if (error) throw error;
  return data;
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

function metadataString(metadata: User['user_metadata'], key: string): string | null {
  const value = metadata?.[key];
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

export async function syncProfileFromMetadata(
  user: User,
): Promise<ClientProfileRecord | null> {
  const existing = await fetchUserProfile(user.id);
  if (!existing) return null;

  const metadata = user.user_metadata;
  const updates: {
    full_name?: string;
    phone?: string | null;
    country_code?: string | null;
  } = {};

  const fullName =
    metadataString(metadata, 'full_name') ?? metadataString(metadata, 'name');
  const phone = metadataString(metadata, 'phone');
  const countryCode = metadataString(metadata, 'country_code')?.toUpperCase();

  if (!existing.full_name && fullName) updates.full_name = fullName;
  if (!existing.phone && phone) updates.phone = phone;
  if (!existing.country_code && countryCode && /^[A-Z]{2}$/.test(countryCode)) {
    updates.country_code = countryCode;
  }

  if (!Object.keys(updates).length) return existing;

  const client = requireSupabase();
  const { data, error } = await client
    .from('profiles')
    .update(updates)
    .eq('id', user.id)
    .select('id, full_name, phone, country_code, created_at, updated_at')
    .maybeSingle();

  if (error) throw error;
  return data ?? existing;
}
