import { adminEnv } from '@/lib/env';
import { supabase } from '@/lib/supabase';

export const MIN_PASSWORD_LENGTH = 12;

export function getAdminRedirect(path: string): string {
  const base = adminEnv.adminSiteUrl ?? window.location.origin;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}

export async function signInWithEmail(email: string, password: string) {
  return supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
}

export async function requestPasswordReset(email: string) {
  return supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: getAdminRedirect('/reset-password'),
  });
}

export async function updatePassword(password: string) {
  return supabase.auth.updateUser({ password });
}

export async function signOut() {
  return supabase.auth.signOut();
}

export function validatePassword(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Include at least one letter and one number.';
  }
  return null;
}

export function authErrorMessage(error: unknown): string {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
        ? String(error.message)
        : '';
  const normalized = message.toLowerCase();

  if (normalized.includes('email not confirmed')) {
    return 'Your administrator email is not verified yet.';
  }
  if (normalized.includes('invalid login credentials')) {
    return 'The email address or password is incorrect.';
  }
  return message || 'We could not complete that request. Please try again.';
}
