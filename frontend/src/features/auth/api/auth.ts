import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

export type RegistrationInput = {
  fullName: string;
  email: string;
  password: string;
  countryCode: string;
  phone?: string;
};

type AuthRedirectPath =
  | '/auth/callback?flow=signup'
  | '/auth/callback?flow=google'
  | '/reset-password';

export function getAuthRedirect(path: AuthRedirectPath): string {
  const configuredOrigin = import.meta.env.VITE_AUTH_REDIRECT_URL?.trim();
  const origin = configuredOrigin || window.location.origin;
  const parsedOrigin = new URL(origin);
  if (parsedOrigin.protocol !== 'http:' && parsedOrigin.protocol !== 'https:') {
    throw new Error('VITE_AUTH_REDIRECT_URL must use HTTP or HTTPS.');
  }
  return new URL(path, parsedOrigin.origin).toString();
}

export async function registerClient(input: RegistrationInput) {
  return supabase.auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      emailRedirectTo: getAuthRedirect('/auth/callback?flow=signup'),
      data: {
        full_name: input.fullName.trim(),
        country_code: input.countryCode.trim().toUpperCase(),
        phone: input.phone?.trim() || null,
      },
    },
  });
}

export async function signInWithEmail(email: string, password: string) {
  return supabase.auth.signInWithPassword({ email: email.trim(), password });
}

export async function signInWithGoogle() {
  const result = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: getAuthRedirect('/auth/callback?flow=google'),
      skipBrowserRedirect: true,
    },
  });

  if (result.error) return result;
  if (!result.data?.url) {
    throw new Error('Google sign-in URL was not returned.');
  }

  const parsedUrl = new URL(result.data.url);
  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    throw new Error('Google sign-in returned an invalid redirect URL.');
  }

  // Navigate explicitly in the current tab so Google OAuth never spawns an extra tab or popup.
  window.location.assign(parsedUrl.toString());
  return result;
}

export async function resendSignupVerification(email: string) {
  return supabase.auth.resend({
    type: 'signup',
    email: email.trim(),
    options: { emailRedirectTo: getAuthRedirect('/auth/callback?flow=signup') },
  });
}

export async function requestPasswordReset(email: string) {
  return supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: getAuthRedirect('/reset-password'),
  });
}

export async function updatePassword(password: string) {
  return supabase.auth.updateUser({ password });
}

export async function signOut() {
  return supabase.auth.signOut({ scope: 'local' });
}

export async function syncProfileFromMetadata(user: User): Promise<void> {
  const { data: profile, error: readError } = await supabase
    .from('profiles')
    .select('full_name, phone, country_code')
    .eq('id', user.id)
    .maybeSingle();

  if (readError) throw readError;
  if (!profile) throw new Error('Your account profile could not be found.');

  const metadata = user.user_metadata;
  const profileChanges: {
    full_name?: string;
    phone?: string | null;
    country_code?: string | null;
  } = {};
  const fullName = metadataString(metadata, 'full_name') ?? metadataString(metadata, 'name');
  const phone = metadataString(metadata, 'phone');
  const countryCode = metadataString(metadata, 'country_code')?.toUpperCase();

  if (!profile.full_name && fullName) profileChanges.full_name = fullName;
  if (!profile.phone && phone) profileChanges.phone = phone;
  if (!profile.country_code && countryCode && /^[A-Z]{2}$/.test(countryCode)) {
    profileChanges.country_code = countryCode;
  }
  if (!Object.keys(profileChanges).length) return;

  const { data, error: updateError } = await supabase
    .from('profiles')
    .update(profileChanges)
    .eq('id', user.id)
    .select('id')
    .maybeSingle();

  if (updateError) throw updateError;
  if (!data) throw new Error('Your account profile could not be updated.');
}

function metadataString(metadata: User['user_metadata'], key: string) {
  const value = metadata[key];
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}
