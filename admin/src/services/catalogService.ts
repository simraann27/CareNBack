import { supabase } from '@/lib/supabase';
import { parseSupabaseError } from '@/lib/supabaseErrors';
import type {
  PackageAddonRow,
  PackagePriceHistoryRow,
  PackageRow,
  PackageTier,
  ServiceAvailabilityStatus,
  ServiceCategoryRow,
  ServiceRow,
} from '@/types/database';

export async function listCategories(): Promise<{
  categories: ServiceCategoryRow[];
  error: string | null;
}> {
  const { data, error } = await supabase
    .from('service_categories')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true });
  if (error) {
    return { categories: [], error: parseSupabaseError(error).message };
  }
  return { categories: (data ?? []) as ServiceCategoryRow[], error: null };
}

export async function saveCategory(input: {
  id?: string;
  slug: string;
  name: string;
  description: string | null;
  isActive: boolean;
  sortOrder: number;
}): Promise<void> {
  const payload = {
    slug: input.slug,
    name: input.name.trim(),
    description: input.description?.trim() || null,
    is_active: input.isActive,
    sort_order: input.sortOrder,
  };
  const res = input.id
    ? await supabase
        .from('service_categories')
        .update(payload)
        .eq('id', input.id)
    : await supabase.from('service_categories').insert(payload);

  if (res.error) throw new Error(parseSupabaseError(res.error).message);
}

export async function listServices(): Promise<{
  services: ServiceRow[];
  categories: ServiceCategoryRow[];
  error: string | null;
  missingSchema: boolean;
}> {
  const [catRes, svcRes] = await Promise.all([
    supabase
      .from('service_categories')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true }),
    supabase
      .from('services')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true }),
  ]);

  const categories = (catRes.data ?? []) as ServiceCategoryRow[];
  if (svcRes.error) {
    const parsed = parseSupabaseError(svcRes.error);
    return {
      services: [],
      categories,
      error: parsed.message,
      missingSchema: parsed.isMissingSchema,
    };
  }
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const services = ((svcRes.data ?? []) as ServiceRow[]).map((s) => ({
    ...s,
    category: catMap.has(s.category_id)
      ? { id: s.category_id, name: catMap.get(s.category_id)!.name }
      : null,
  }));
  return { services, categories, error: null, missingSchema: false };
}

export async function saveService(input: {
  id?: string;
  categoryId: string;
  slug: string;
  name: string;
  description: string | null;
  availabilityStatus: ServiceAvailabilityStatus;
  isVisible: boolean;
  isArchived: boolean;
  defaultAgencyFeeCents: number;
  sortOrder: number;
}): Promise<void> {
  const payload = {
    category_id: input.categoryId,
    slug: input.slug,
    name: input.name.trim(),
    description: input.description?.trim() || null,
    availability_status: input.availabilityStatus,
    is_visible: input.isVisible,
    is_archived: input.isArchived,
    default_agency_fee_cents: Math.max(0, input.defaultAgencyFeeCents),
    sort_order: input.sortOrder,
  };
  const res = input.id
    ? await supabase.from('services').update(payload).eq('id', input.id)
    : await supabase.from('services').insert(payload);

  if (res.error) throw new Error(parseSupabaseError(res.error).message);
}

export async function listPackages(): Promise<{
  packages: PackageRow[];
  addons: PackageAddonRow[];
  links: { package_id: string; service_id: string }[];
  error: string | null;
  missingSchema: boolean;
}> {
  const [pkgRes, addonRes, linkRes] = await Promise.allSettled([
    supabase
      .from('packages')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true }),
    supabase
      .from('package_addons')
      .select('*')
      .order('sort_order', { ascending: true }),
    supabase.from('package_services').select('package_id, service_id'),
  ]);

  if (pkgRes.status === 'fulfilled' && pkgRes.value.error) {
    const parsed = parseSupabaseError(pkgRes.value.error);
    return {
      packages: [],
      addons: [],
      links: [],
      error: parsed.message,
      missingSchema: parsed.isMissingSchema,
    };
  }
  if (pkgRes.status === 'rejected') {
    const parsed = parseSupabaseError(pkgRes.reason);
    return {
      packages: [],
      addons: [],
      links: [],
      error: parsed.message,
      missingSchema: parsed.isMissingSchema,
    };
  }

  return {
    packages: (pkgRes.value.data ?? []) as PackageRow[],
    addons:
      addonRes.status === 'fulfilled' && !addonRes.value.error
        ? ((addonRes.value.data ?? []) as PackageAddonRow[])
        : [],
    links:
      linkRes.status === 'fulfilled' && !linkRes.value.error
        ? ((linkRes.value.data ?? []) as {
            package_id: string;
            service_id: string;
          }[])
        : [],
    error: null,
    missingSchema: false,
  };
}

export async function savePackage(input: {
  id?: string;
  slug: string;
  tier: PackageTier;
  name: string;
  summary: string | null;
  agencyFeeCents: number | null;
  inclusions: string[];
  exclusions: string[];
  thirdPartyDisclaimer: string;
  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;
  serviceIds: string[];
  changeReason?: string;
}): Promise<void> {
  if (input.id) {
    // Use transactional versioning RPC when updating pricing/inclusions/exclusions
    const { error: rpcErr } = await supabase.rpc('update_package_pricing', {
      _package_id: input.id,
      _agency_fee_cents: input.agencyFeeCents,
      _inclusions: input.inclusions,
      _exclusions: input.exclusions,
      _change_reason: input.changeReason?.trim() || 'Package updated from admin portal',
    });
    if (rpcErr) throw new Error(parseSupabaseError(rpcErr).message);

    const { error: metaErr } = await supabase
      .from('packages')
      .update({
        slug: input.slug,
        tier: input.tier,
        name: input.name.trim(),
        summary: input.summary?.trim() || null,
        third_party_disclaimer: input.thirdPartyDisclaimer.trim(),
        is_active: input.isActive,
        is_featured: input.isFeatured,
        sort_order: input.sortOrder,
      })
      .eq('id', input.id);
    if (metaErr) throw new Error(parseSupabaseError(metaErr).message);

    await supabase.from('package_services').delete().eq('package_id', input.id);
    if (input.serviceIds.length > 0) {
      await supabase.from('package_services').insert(
        input.serviceIds.map((service_id) => ({
          package_id: input.id!,
          service_id,
        })),
      );
    }
    return;
  }

  const { data, error } = await supabase
    .from('packages')
    .insert({
      slug: input.slug,
      tier: input.tier,
      name: input.name.trim(),
      summary: input.summary?.trim() || null,
      agency_fee_cents: input.agencyFeeCents,
      inclusions: input.inclusions,
      exclusions: input.exclusions,
      third_party_disclaimer: input.thirdPartyDisclaimer.trim(),
      is_active: input.isActive,
      is_featured: input.isFeatured,
      sort_order: input.sortOrder,
    })
    .select('id')
    .single();
  if (error) throw new Error(parseSupabaseError(error).message);

  if (input.serviceIds.length > 0) {
    await supabase.from('package_services').insert(
      input.serviceIds.map((service_id) => ({
        package_id: data.id,
        service_id,
      })),
    );
  }
}

export async function fetchPackageHistory(
  packageId: string,
): Promise<PackagePriceHistoryRow[]> {
  const { data } = await supabase
    .from('package_price_history')
    .select('*')
    .eq('package_id', packageId)
    .order('version', { ascending: false });
  return (data ?? []) as PackagePriceHistoryRow[];
}

export async function savePackageAddon(input: {
  id?: string;
  packageId: string | null;
  name: string;
  description: string | null;
  feeCents: number;
  feeType: 'agency_fee' | 'third_party_estimate';
  isActive: boolean;
}): Promise<void> {
  const payload = {
    package_id: input.packageId,
    name: input.name.trim(),
    description: input.description?.trim() || null,
    fee_cents: Math.max(0, input.feeCents),
    fee_type: input.feeType,
    is_active: input.isActive,
  };
  const res = input.id
    ? await supabase.from('package_addons').update(payload).eq('id', input.id)
    : await supabase.from('package_addons').insert(payload);
  if (res.error) throw new Error(parseSupabaseError(res.error).message);
}
