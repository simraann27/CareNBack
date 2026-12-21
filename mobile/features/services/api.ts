import { safeUserErrorMessage } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
import type { ServiceCategoryRecord } from '@/types/client';

export async function fetchActiveServiceCategories(): Promise<ServiceCategoryRecord[]> {
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('service_categories')
    .select('id, slug, name, description, sort_order')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true });

  if (error) {
    throw new Error(
      safeUserErrorMessage(error, 'Unable to load service categories.'),
    );
  }
  return data ?? [];
}
