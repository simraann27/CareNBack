import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    'Missing Supabase configuration. Set VITE_SUPABASE_URL and ' +
      'VITE_SUPABASE_PUBLISHABLE_KEY in admin/.env.local.',
  );
}

try {
  const parsedUrl = new URL(supabaseUrl);
  if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
    throw new Error();
  }
} catch {
  throw new Error('VITE_SUPABASE_URL must be a valid HTTP or HTTPS URL.');
}

// Isolated storage key keeps admin sessions separate from the public client app.
export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    storageKey: 'care-and-back-admin-auth',
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
