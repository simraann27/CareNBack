import { supabase } from '@/lib/supabase';

export async function loadProvider(owner: string) {
  const [profile, catalog] = await Promise.all([
    supabase
      .from('provider_profiles')
      .select(
        `id,business_name,contact_phone,city_label,email,website_url,professional_details,approval_status,correction_notes,
        correction_requested_at,verification_expires_at,created_at,
        provider_categories(category_id),provider_public_profiles(display_name,is_published,description),
        provider_documents(id,file_name,verification_status,created_at)`,
      )
      .eq('owner_profile_id', owner)
      .maybeSingle(),
    supabase
      .from('service_categories')
      .select('id,name,slug,is_active')
      .eq('is_active', true)
      .order('sort_order')
      .order('name'),
  ]);
  if (profile.error || catalog.error)
    throw new Error('Unable to load provider information. Please retry.');
  const data = profile.data;
  const listing = data?.provider_public_profiles;
  return {
    data,
    listing: Array.isArray(listing) ? listing[0] : listing,
    categories: catalog.data ?? [],
  };
}
