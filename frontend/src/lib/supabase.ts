import { createClient } from '@supabase/supabase-js';
import { vendorSite } from './portalSites';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    'Missing Supabase configuration. Set VITE_SUPABASE_URL and ' +
      'VITE_SUPABASE_PUBLISHABLE_KEY in frontend/.env.local.',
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

export const supabase = createClient(supabaseUrl, supabasePublishableKey, vendorSite ? {
  auth: { storageKey: 'care-and-back-vendor-auth', detectSessionInUrl: false },
} : {});
