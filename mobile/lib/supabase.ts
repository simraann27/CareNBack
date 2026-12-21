import 'react-native-url-polyfill/auto';
import { AppState, type AppStateStatus } from 'react-native';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { isSupabaseConfigured, mobileEnv } from '@/lib/env';
import { ExpoSecureStoreAdapter } from '@/lib/secureStorage';

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(mobileEnv.supabaseUrl, mobileEnv.supabaseKey, {
      auth: {
        storage: ExpoSecureStoreAdapter,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

let appStateListenerRegistered = false;

if (supabase && !appStateListenerRegistered) {
  appStateListenerRegistered = true;
  AppState.addEventListener('change', (nextState: AppStateStatus) => {
    if (nextState === 'active') {
      void supabase.auth.startAutoRefresh();
    } else {
      void supabase.auth.stopAutoRefresh();
    }
  });
}

export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in mobile/.env.local.',
    );
  }
  return supabase;
}
