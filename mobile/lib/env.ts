const rawSupabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const rawSupabaseKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
  '';
const rawAuthRedirectUrl = process.env.EXPO_PUBLIC_AUTH_REDIRECT_URL?.trim() ?? '';

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const mobileEnv = {
  supabaseUrl: rawSupabaseUrl,
  supabaseKey: rawSupabaseKey,
  authRedirectUrl: rawAuthRedirectUrl || 'carenback://auth/callback',
} as const;

export const isSupabaseConfigured =
  isValidHttpUrl(mobileEnv.supabaseUrl) && mobileEnv.supabaseKey.length > 0;
