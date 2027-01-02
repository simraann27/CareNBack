import { createClient } from '@supabase/supabase-js';
import type { DirectoryDetails } from '../../../../shared/serviceDirectory';

// Always use the public RLS projection, even when a staff member is browsing.
const catalog = createClient(
  import.meta.env.VITE_SUPABASE_URL.trim(), import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY.trim(),
  { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'public-directory' } },
);

export type Category = { id: string; name: string; slug: string };
export type Listing = DirectoryDetails & {
  provider_profile_id: string;
  display_name: string;
  description: string | null;
  website_url: string | null;
  categories: Category[];
  cities: string[];
};

export async function getDirectory(signal: AbortSignal, id?: string) {
  const categories = await catalog.from('service_categories').select('id,name,slug')
    .eq('is_active', true).order('sort_order').order('name').abortSignal(signal);
  if (categories.error) throw categories.error;
  const byId = new Map(categories.data.map(c => [c.id, c]));
  const listings: Listing[] = [];
  const batchSize = 100;
  for (let offset = 0; ; offset += batchSize) {
    // Public profile columns only. Optional directory fields arrive with the migration.
    const query = catalog.from('provider_public_profiles').select('*').eq('is_published', true);
    if (id) query.eq('provider_profile_id', id);
    const profiles = await query
      .order('display_name').order('provider_profile_id')
      .range(offset, offset + batchSize - 1).abortSignal(signal);
    if (profiles.error) throw profiles.error;
    if (!profiles.data.length) break;
    const batch = new Map<string, Listing>(profiles.data.map(p => [p.provider_profile_id, {
      ...p, categories: [], cities: p.directory_city ? [p.directory_city] : [],
    }]));
    const ids = [...batch.keys()];
    const [links, areas] = await Promise.all([
      catalog.from('provider_categories').select('provider_profile_id,category_id')
        .in('provider_profile_id', ids).abortSignal(signal),
      catalog.from('provider_locations').select('provider_profile_id,india_cities(name)')
        .in('provider_profile_id', ids).abortSignal(signal),
    ]);
    if (links.error || areas.error) throw links.error || areas.error;
    for (const link of links.data) {
      const category = byId.get(link.category_id);
      if (category) batch.get(link.provider_profile_id)?.categories.push(category);
    }
    for (const area of areas.data) {
      const city = (area.india_cities as unknown as {name: string} | null)?.name;
      const list = batch.get(area.provider_profile_id)?.cities;
      if (city && list && !list.includes(city)) list.push(city);
    }
    for (const p of batch.values()) if (p.categories.length) listings.push(p);
    if (profiles.data.length < batchSize) break;
  }
  return { id, categories: categories.data as Category[], listings };
}

export function searchListings(rows: Listing[], query: string, city: string, category: string) {
  const words = query.trim().toLowerCase().split(/\s+/);
  return rows.filter(p => {
    if (city && !p.cities.includes(city)) return false;
    if (category && !p.categories.some(c => c.slug === category)) return false;
    const text = [p.display_name, p.description, p.directory_service, ...p.cities,
      ...p.categories.map(c => c.name)].join(' ').toLowerCase();
    return words.every(word => text.includes(word));
  });
}
