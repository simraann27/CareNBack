import { supabase } from '@/lib/supabase';
import type { DirectoryDetails } from '../../../shared/serviceDirectory';
import { parseSupabaseError } from '@/lib/supabaseErrors';
import type {
  ProviderAffiliationRow,
  ProviderDocumentRow,
  ProviderDocumentStatus,
  ProviderNotificationRow,
  ProviderProfileRow,
  ProviderPublicProfileRow,
  ProviderReviewHistoryRow,
  ServiceCategoryRow,
} from '@/types/database';

export type ProviderEnriched = ProviderProfileRow & {
  publicProfile: (ProviderPublicProfileRow & DirectoryDetails) | null;
  categoryIds: string[];
  categoryNames: string[];
};

export async function listProviders(): Promise<{
  providers: ProviderEnriched[];
  categories: ServiceCategoryRow[];
  hasExtendedCols: boolean;
  error: string | null;
  missingSchema: boolean;
}> {
  let hasExtendedCols = true;
  let profileRows: ProviderProfileRow[] = [];

  const extRes = await supabase
    .from('provider_profiles')
    .select(
      'id, owner_profile_id, business_name, contact_phone, email, website_url, city_label, verification_notes, correction_notes, correction_requested_at, verification_expires_at, approval_status, reviewed_by, reviewed_at, created_at, updated_at',
    )
    .order('updated_at', { ascending: false });

  if (extRes.error && parseSupabaseError(extRes.error).isMissingSchema) {
    hasExtendedCols = false;
    const baseRes = await supabase
      .from('provider_profiles')
      .select(
        'id, owner_profile_id, business_name, contact_phone, approval_status, reviewed_by, reviewed_at, created_at, updated_at',
      )
      .order('updated_at', { ascending: false });
    if (baseRes.error) {
      const parsed = parseSupabaseError(baseRes.error);
      return {
        providers: [],
        categories: [],
        hasExtendedCols: false,
        error: parsed.message,
        missingSchema: parsed.isMissingSchema,
      };
    }
    profileRows = (baseRes.data ?? []) as ProviderProfileRow[];
  } else if (extRes.error) {
    const parsed = parseSupabaseError(extRes.error);
    return {
      providers: [],
      categories: [],
      hasExtendedCols: true,
      error: parsed.message,
      missingSchema: parsed.isMissingSchema,
    };
  } else {
    profileRows = (extRes.data ?? []) as ProviderProfileRow[];
  }

  const [pubRes, catRes, linkRes] = await Promise.allSettled([
    supabase
      .from('provider_public_profiles')
      .select('*'),
    supabase
      .from('service_categories')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true }),
    supabase
      .from('provider_categories')
      .select('provider_profile_id, category_id'),
  ]);

  const pubMap = new Map<string, ProviderPublicProfileRow>();
  if (pubRes.status === 'fulfilled' && !pubRes.value.error) {
    for (const r of (pubRes.value.data ?? []) as ProviderPublicProfileRow[]) {
      pubMap.set(r.provider_profile_id, r);
    }
  }

  const categories =
    catRes.status === 'fulfilled' && !catRes.value.error
      ? ((catRes.value.data ?? []) as ServiceCategoryRow[])
      : [];
  const catNameMap = new Map(categories.map((c) => [c.id, c.name]));

  const linkMap = new Map<string, string[]>();
  if (linkRes.status === 'fulfilled' && !linkRes.value.error) {
    for (const l of (linkRes.value.data ?? []) as {
      provider_profile_id: string;
      category_id: string;
    }[]) {
      const arr = linkMap.get(l.provider_profile_id) ?? [];
      arr.push(l.category_id);
      linkMap.set(l.provider_profile_id, arr);
    }
  }

  const providers: ProviderEnriched[] = profileRows.map((p) => {
    const categoryIds = linkMap.get(p.id) ?? [];
    return {
      ...p,
      publicProfile: pubMap.get(p.id) ?? null,
      categoryIds,
      categoryNames: categoryIds
        .map((id) => catNameMap.get(id))
        .filter((n): n is string => Boolean(n)),
    };
  });

  return {
    providers,
    categories,
    hasExtendedCols,
    error: null,
    missingSchema: false,
  };
}

export async function processProviderApplication(input: {
  providerProfileId: string;
  action: 'approve' | 'reject' | 'request_corrections' | 'suspend' | 'reactivate';
  notes?: string;
  publishIfApproved?: boolean;
  verificationExpiresAt?: string | null;
  notifyApplicant?: boolean;
}): Promise<void> {
  const { error } = await supabase.rpc('process_provider_application', {
    _provider_profile_id: input.providerProfileId,
    _action: input.action,
    _notes: input.notes?.trim() || null,
    _publish_if_approved: Boolean(input.publishIfApproved),
    _verification_expires_at: input.verificationExpiresAt || null,
    _notify_applicant: input.notifyApplicant ?? true,
  });

  if (error) throw new Error(parseSupabaseError(error).message);
}

export async function setProviderPublished(
  providerProfileId: string,
  isPublished: boolean,
): Promise<void> {
  const { error } = await supabase.rpc('set_provider_listing_published', {
    _provider_profile_id: providerProfileId,
    _is_published: isPublished,
  });
  if (error) throw new Error(parseSupabaseError(error).message);
}

export async function updateProviderDetails(
  providerProfileId: string,
  input: {
    business_name: string;
    contact_phone: string | null;
    email?: string | null;
    website_url?: string | null;
    city_label?: string | null;
    verification_notes?: string | null;
    verification_expires_at?: string | null;
  },
  hasExtendedCols: boolean,
): Promise<void> {
  const payload = hasExtendedCols
    ? input
    : {
        business_name: input.business_name,
        contact_phone: input.contact_phone,
      };

  const { error } = await supabase
    .from('provider_profiles')
    .update(payload)
    .eq('id', providerProfileId);
  if (error) throw new Error(parseSupabaseError(error).message);
}

export async function upsertProviderPublicProfile(input: {
  existing: boolean;
  directory?: DirectoryDetails;
  providerProfileId: string;
  displayName: string;
  description: string | null;
  websiteUrl: string | null;
}): Promise<void> {
  const values = {
    display_name: input.displayName.trim(),
    description: input.description?.trim() || null,
    website_url: input.websiteUrl?.trim() || null,
    ...input.directory,
  };
  // The profile ID is insertable but cannot be updated by an admin.
  const table = supabase.from('provider_public_profiles');
  const request = input.existing
    ? table.update(values).eq('provider_profile_id', input.providerProfileId)
    : table.insert({ ...values, provider_profile_id: input.providerProfileId });
  const { error } = await request.select('provider_profile_id').single();
  if (error) throw new Error(parseSupabaseError(error).message);
}

export async function setProviderCategories(
  providerProfileId: string,
  categoryIds: string[],
  previous: string[],
): Promise<void> {
  const added = categoryIds.filter(id => !previous.includes(id));
  const removed = previous.filter(id => !categoryIds.includes(id));
  if (added.length) {
    const { error: insErr } = await supabase.from('provider_categories').insert(
      added.map((category_id) => ({
        provider_profile_id: providerProfileId,
        category_id,
      })),
    );
    if (insErr) throw new Error(parseSupabaseError(insErr).message);
  }
  if (removed.length) {
    const { error } = await supabase.from('provider_categories').delete()
      .eq('provider_profile_id', providerProfileId).in('category_id', removed);
    if (error) throw new Error(parseSupabaseError(error).message);
  }
}

export async function fetchProviderDetail(providerProfileId: string): Promise<{
  documents: ProviderDocumentRow[];
  affiliations: ProviderAffiliationRow[];
  history: ProviderReviewHistoryRow[];
  notifications: ProviderNotificationRow[];
  extendedMissing: boolean;
}> {
  const [docsRes, affRes, histRes, notifRes] = await Promise.allSettled([
    supabase
      .from('provider_documents')
      .select('*')
      .eq('provider_profile_id', providerProfileId)
      .order('created_at', { ascending: false }),
    supabase
      .from('provider_affiliations')
      .select('*')
      .eq('provider_profile_id', providerProfileId)
      .order('created_at', { ascending: false }),
    supabase
      .from('provider_review_history')
      .select('*')
      .eq('provider_profile_id', providerProfileId)
      .order('created_at', { ascending: false }),
    supabase
      .from('provider_notifications')
      .select('*')
      .eq('provider_profile_id', providerProfileId)
      .order('created_at', { ascending: false }),
  ]);

  const extendedMissing =
    (docsRes.status === 'fulfilled' &&
      Boolean(docsRes.value.error) &&
      parseSupabaseError(docsRes.value.error).isMissingSchema) ||
    (histRes.status === 'fulfilled' &&
      Boolean(histRes.value.error) &&
      parseSupabaseError(histRes.value.error).isMissingSchema);

  return {
    documents:
      docsRes.status === 'fulfilled' && !docsRes.value.error
        ? ((docsRes.value.data ?? []) as ProviderDocumentRow[])
        : [],
    affiliations:
      affRes.status === 'fulfilled' && !affRes.value.error
        ? ((affRes.value.data ?? []) as ProviderAffiliationRow[])
        : [],
    history:
      histRes.status === 'fulfilled' && !histRes.value.error
        ? ((histRes.value.data ?? []) as ProviderReviewHistoryRow[])
        : [],
    notifications:
      notifRes.status === 'fulfilled' && !notifRes.value.error
        ? ((notifRes.value.data ?? []) as ProviderNotificationRow[])
        : [],
    extendedMissing,
  };
}

export async function openCredential(path: string) {
  const {data,error} = await supabase.storage.from('provider-documents').createSignedUrl(path,60);
  if (error || !data?.signedUrl) throw new Error('Unable to open this credential.');
  window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
}

export async function reviewProviderDocument(input: {
  documentId: string;
  status: ProviderDocumentStatus;
  reviewNotes: string | null;
  reviewedBy: string | null;
}): Promise<void> {
  const { error } = await supabase
    .from('provider_documents')
    .update({
      verification_status: input.status,
      review_notes: input.reviewNotes?.trim() || null,
      reviewed_by: input.reviewedBy,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', input.documentId).select('id').single();
  if (error) throw new Error(parseSupabaseError(error).message);
}

export async function addProviderAffiliation(input: {
  providerProfileId: string;
  affiliatedProviderId: string;
  relationshipType: ProviderAffiliationRow['relationship_type'];
  notes: string | null;
}): Promise<void> {
  const { error } = await supabase.from('provider_affiliations').insert({
    provider_profile_id: input.providerProfileId,
    affiliated_provider_id: input.affiliatedProviderId,
    relationship_type: input.relationshipType,
    notes: input.notes?.trim() || null,
  });
  if (error) throw new Error(parseSupabaseError(error).message);
}

export async function removeProviderAffiliation(id: string): Promise<void> {
  const { error } = await supabase
    .from('provider_affiliations')
    .delete()
    .eq('id', id);
  if (error) throw new Error(parseSupabaseError(error).message);
}
