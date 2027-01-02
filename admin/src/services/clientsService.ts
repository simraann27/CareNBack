import { supabase } from '@/lib/supabase';
import { parseSupabaseError } from '@/lib/supabaseErrors';
import type {
  AccountStatus,
  CaseRow,
  ClientDetailsRow,
  ClientDocumentMetaRow,
  ProfileRow,
} from '@/types/database';

export type ClientSummary = ProfileRow & {
  account_status: AccountStatus;
  roles: string[];
  caseCount: number;
};

export async function listClients(includeAllRoles = false) {
  const clients: ClientSummary[] = [];
  const batchSize = 500;
  for (let offset = 0; ; offset += batchSize) {
    const { data, error } = await supabase
      .from('profiles')
      .select(
        'id,full_name,phone,country_code,created_at,updated_at,account_status,roles:user_roles!user_roles_profile_id_fkey!inner(role),cases!cases_client_profile_id_fkey(count)',
      )
      .order('created_at', { ascending: false })
      .order('id')
      .range(offset, offset + batchSize - 1);
    if (error) {
      const parsed = parseSupabaseError(error);
      return {
        clients: [],
        hasAccountStatusCol: !parsed.isMissingSchema,
        error: parsed.message,
        missingSchema: parsed.isMissingSchema,
      };
    }
    for (const { roles, cases, ...profile } of data) {
      const assigned = roles.map(({ role }) => role as string);
      if (!includeAllRoles && !assigned.includes('client')) continue;
      clients.push({ ...profile, roles: assigned, caseCount: cases[0]?.count ?? 0 });
    }
    if (data.length < batchSize) break;
  }
  return { clients, hasAccountStatusCol: true, error: null, missingSchema: false };
}

export async function fetchClientDetail(profileId: string): Promise<{
  details: Pick<
    ClientDetailsRow,
    'care_recipient' | 'country_of_residence' | 'preferred_language' | 'time_zone'
  > | null;
  cases: CaseRow[];
  documents: ClientDocumentMetaRow[];
  docsRestricted: boolean;
}> {
  const [detailsRes, casesRes, docsRes] = await Promise.allSettled([
    supabase
      .from('client_profiles')
      .select('care_recipient,country_of_residence,preferred_language,time_zone')
      .eq('profile_id', profileId)
      .maybeSingle(),
    supabase
      .from('cases')
      .select('*')
      .eq('client_profile_id', profileId)
      .order('updated_at', { ascending: false }),
    // Metadata only — never exposes file bodies automatically.
    supabase
      .from('client_documents')
      .select(
        'id, profile_id, category_group, category_slug, file_name, storage_path, mime_type, file_size_bytes, created_at',
      )
      .eq('profile_id', profileId)
      .order('created_at', { ascending: false }),
  ]);

  const cases =
    casesRes.status === 'fulfilled' && !casesRes.value.error
      ? ((casesRes.value.data ?? []) as CaseRow[])
      : [];

  let documents: ClientDocumentMetaRow[] = [];
  let docsRestricted = false;
  if (docsRes.status === 'fulfilled' && !docsRes.value.error) {
    documents = (docsRes.value.data ?? []) as ClientDocumentMetaRow[];
  } else {
    docsRestricted = true;
  }

  const details = detailsRes.status === 'fulfilled' ? detailsRes.value.data : null;
  return { cases, documents, docsRestricted, details };
}

export async function getClientDocumentSignedUrl(
  storagePath: string,
  ttlSeconds = 60,
): Promise<string> {
  const { data, error } = await supabase.storage
    .from('client-documents')
    .createSignedUrl(storagePath, ttlSeconds);

  if (error || !data?.signedUrl) {
    throw new Error(error?.message || 'Unable to generate secure document link.');
  }

  // Record audit event for private document access when audit RPC exists.
  await supabase.rpc('log_admin_audit', {
    _action: 'document.signed_url_created',
    _entity_type: 'client_document',
    _entity_id: storagePath,
    _summary: 'Generated short-lived signed URL for private client document',
    _metadata: { ttl_seconds: ttlSeconds },
    _severity: 'security',
  });

  return data.signedUrl;
}

export async function adminUpdateClientProfile(input: {
  profileId: string;
  fullName: string;
  phone: string | null;
  countryCode: string | null;
}): Promise<void> {
  const { error } = await supabase.rpc('admin_update_profile', {
    _profile_id: input.profileId,
    _full_name: input.fullName,
    _phone: input.phone,
    _country_code: input.countryCode,
  });
  if (error) throw new Error(parseSupabaseError(error).message);
}

export async function setClientAccountStatus(input: {
  profileId: string;
  status: AccountStatus;
  reason?: string;
}): Promise<void> {
  const { error } = await supabase.rpc('set_client_account_status', {
    _profile_id: input.profileId,
    _status: input.status,
    _reason: input.reason ?? null,
  });
  if (error) throw new Error(parseSupabaseError(error).message);
}

export async function grantVendorAccess(id: string) {
  const { error } = await supabase.rpc('grant_provider_role', { _profile_id: id });
  if (error) throw new Error(parseSupabaseError(error, 'Unable to grant vendor access.').message);
}
