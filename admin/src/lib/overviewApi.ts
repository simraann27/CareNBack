import { supabase } from '@/lib/supabase';
import type { CaseStatus } from '@/types/database';

export type ProviderApprovalStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'suspended';

export type SectionLoadError = {
  section: string;
  message: string;
};

export type OverviewAttentionItem = {
  id: string;
  kind:
    | 'pending_provider'
    | 'unpublished_provider'
    | 'empty_catalog'
    | 'open_support'
    | 'pending_refund';
  title: string;
  detail: string;
  to: string;
  timestamp: string | null;
  priority: 'high' | 'medium';
};

export type OverviewActivityItem = {
  id: string;
  kind:
    | 'provider_submitted'
    | 'provider_reviewed'
    | 'client_registered'
    | 'provider_role_granted'
    | 'audit_event';
  title: string;
  detail: string;
  timestamp: string;
  to: string;
};

export type OverviewMetrics = {
  totalClients: number | null;
  totalProviders: number | null;
  pendingProviders: number | null;
  approvedProviders: number | null;
  suspendedProviders: number | null;
  publishedProviders: number | null;
  activeCategories: number | null;
  activeCases: number | null;
  upcomingBookings: number | null;
  pendingQuotes: number | null;
  succeededPaymentsCents: number | null;
  pendingPaymentsCount: number | null;
  openTickets: number | null;
};

export type OverviewData = {
  metrics: OverviewMetrics;
  casePipeline: Record<CaseStatus, number> | null;
  attentionItems: OverviewAttentionItem[];
  activityItems: OverviewActivityItem[];
  errors: SectionLoadError[];
  fetchedAt: string;
  clientsAvailable: boolean;
  providersAvailable: boolean;
  catalogAvailable: boolean;
  casesAvailable: boolean;
  bookingsAvailable: boolean;
  quotesAvailable: boolean;
  paymentsAvailable: boolean;
  supportAvailable: boolean;
};

export type SearchResultItem = {
  id: string;
  entity: 'provider' | 'client' | 'category' | 'case';
  title: string;
  subtitle: string;
  to: string;
};

export type SearchResponse = {
  results: SearchResultItem[];
  error: string | null;
};

type ProviderRow = {
  id: string;
  business_name: string;
  approval_status: ProviderApprovalStatus;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
};

type PublicProviderRow = {
  provider_profile_id: string;
  is_published: boolean;
};

type RoleRow = {
  profile_id: string;
  role: 'client' | 'provider' | 'agency_admin';
  granted_at: string;
};

type ProfileSummaryRow = {
  id: string;
  full_name: string | null;
  country_code: string | null;
};

type CategoryRow = {
  id: string;
  name: string;
  is_active: boolean;
  updated_at: string;
};

function extractErrorMessage(reason: unknown, fallback: string): string {
  if (reason instanceof Error && reason.message) return reason.message;
  if (typeof reason === 'object' && reason !== null && 'message' in reason) {
    const msg = String(reason.message);
    if (msg.trim()) return msg;
  }
  return fallback;
}

function formatStatusLabel(status: ProviderApprovalStatus): string {
  switch (status) {
    case 'approved':
      return 'Approved';
    case 'rejected':
      return 'Rejected';
    case 'suspended':
      return 'Suspended';
    default:
      return 'Pending review';
  }
}

export async function fetchOverviewData(): Promise<OverviewData> {
  const errors: SectionLoadError[] = [];

  const [
    clientCountRes,
    providersRes,
    publicProvidersRes,
    recentRolesRes,
    categoriesRes,
    casesRes,
    bookingsRes,
    quotesRes,
    paymentsRes,
    ticketsRes,
    refundsRes,
    auditRes,
  ] = await Promise.allSettled([
    supabase
      .from('user_roles')
      .select('profile_id', { count: 'exact', head: true })
      .eq('role', 'client'),
    supabase
      .from('provider_profiles')
      .select(
        'id, business_name, approval_status, reviewed_at, created_at, updated_at',
      )
      .order('updated_at', { ascending: false })
      .limit(250),
    supabase
      .from('provider_public_profiles')
      .select('provider_profile_id, is_published')
      .limit(250),
    supabase
      .from('user_roles')
      .select('profile_id, role, granted_at')
      .in('role', ['client', 'provider'])
      .order('granted_at', { ascending: false })
      .limit(8),
    supabase
      .from('service_categories')
      .select('id, name, is_active, updated_at')
      .order('name', { ascending: true })
      .limit(100),
    supabase.from('cases').select('id, status').limit(500),
    supabase
      .from('bookings')
      .select('id', { count: 'exact', head: true })
      .in('status', ['planned', 'pending_confirmation', 'confirmed', 'changed'])
      .gte('scheduled_start', new Date().toISOString()),
    supabase
      .from('quotes')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending'),
    supabase.from('payments').select('amount_cents, status').limit(500),
    supabase
      .from('support_tickets')
      .select('id, subject, status, priority, created_at')
      .in('status', ['open', 'in_progress', 'waiting_client'])
      .limit(100),
    supabase
      .from('refunds')
      .select('id, amount_cents, status, created_at')
      .eq('status', 'requested')
      .limit(20),
    supabase
      .from('audit_logs')
      .select('id, action, entity_type, summary, created_at')
      .order('created_at', { ascending: false })
      .limit(10),
  ]);

  // Clients
  let totalClients: number | null = null;
  let clientsAvailable = false;
  if (clientCountRes.status === 'fulfilled' && !clientCountRes.value.error) {
    totalClients = clientCountRes.value.count ?? 0;
    clientsAvailable = true;
  } else {
    errors.push({
      section: 'Clients',
      message: extractErrorMessage(
        clientCountRes.status === 'fulfilled'
          ? clientCountRes.value.error
          : clientCountRes.reason,
        'Unable to read client count.',
      ),
    });
  }

  // Providers
  let totalProviders: number | null = null;
  let pendingProviders: number | null = null;
  let approvedProviders: number | null = null;
  let suspendedProviders: number | null = null;
  let publishedProviders: number | null = null;
  let providersAvailable = false;
  const providerRows: ProviderRow[] = [];
  const publishedMap = new Map<string, boolean>();

  if (
    publicProvidersRes.status === 'fulfilled' &&
    !publicProvidersRes.value.error
  ) {
    for (const row of (publicProvidersRes.value.data ?? []) as PublicProviderRow[]) {
      publishedMap.set(row.provider_profile_id, row.is_published);
    }
  }

  if (providersRes.status === 'fulfilled' && !providersRes.value.error) {
    const rows = (providersRes.value.data ?? []) as ProviderRow[];
    providerRows.push(...rows);
    providersAvailable = true;
    totalProviders = rows.length;
    pendingProviders = rows.filter((r) => r.approval_status === 'pending').length;
    const approvedRows = rows.filter((r) => r.approval_status === 'approved');
    approvedProviders = approvedRows.length;
    suspendedProviders = rows.filter(
      (r) => r.approval_status === 'suspended',
    ).length;

    if (
      publicProvidersRes.status === 'fulfilled' &&
      !publicProvidersRes.value.error
    ) {
      publishedProviders = approvedRows.filter(
        (r) => publishedMap.get(r.id) === true,
      ).length;
    }
  } else {
    errors.push({
      section: 'Providers',
      message: extractErrorMessage(
        providersRes.status === 'fulfilled'
          ? providersRes.value.error
          : providersRes.reason,
        'Unable to read provider profiles.',
      ),
    });
  }

  // Categories
  let activeCategories: number | null = null;
  let catalogAvailable = false;
  if (categoriesRes.status === 'fulfilled' && !categoriesRes.value.error) {
    const rows = (categoriesRes.value.data ?? []) as CategoryRow[];
    activeCategories = rows.filter((c) => c.is_active).length;
    catalogAvailable = true;
  }

  // Cases & 8-stage Pipeline (optional until migration 202612290003 is applied)
  let activeCases: number | null = null;
  let casePipeline: Record<CaseStatus, number> | null = null;
  let casesAvailable = false;
  if (casesRes.status === 'fulfilled' && !casesRes.value.error) {
    casesAvailable = true;
    const pipeline: Record<CaseStatus, number> = {
      new_contacted: 0,
      doctor_match_quote: 0,
      approved_payment_due: 0,
      preparing_confirmed: 0,
      in_india_returning: 0,
      followup_completed: 0,
      on_hold: 0,
      cancelled: 0,
    };
    for (const row of (casesRes.value.data ?? []) as { status: CaseStatus }[]) {
      if (row.status in pipeline) {
        pipeline[row.status] += 1;
      }
    }
    casePipeline = pipeline;
    activeCases =
      pipeline.new_contacted +
      pipeline.doctor_match_quote +
      pipeline.approved_payment_due +
      pipeline.preparing_confirmed +
      pipeline.in_india_returning +
      pipeline.on_hold;
  }

  // Bookings
  let upcomingBookings: number | null = null;
  let bookingsAvailable = false;
  if (bookingsRes.status === 'fulfilled' && !bookingsRes.value.error) {
    bookingsAvailable = true;
    upcomingBookings = bookingsRes.value.count ?? 0;
  }

  // Quotes
  let pendingQuotes: number | null = null;
  let quotesAvailable = false;
  if (quotesRes.status === 'fulfilled' && !quotesRes.value.error) {
    quotesAvailable = true;
    pendingQuotes = quotesRes.value.count ?? 0;
  }

  // Payments
  let succeededPaymentsCents: number | null = null;
  let pendingPaymentsCount: number | null = null;
  let paymentsAvailable = false;
  if (paymentsRes.status === 'fulfilled' && !paymentsRes.value.error) {
    paymentsAvailable = true;
    let succeeded = 0;
    let pending = 0;
    for (const row of (paymentsRes.value.data ?? []) as {
      amount_cents: number;
      status: string;
    }[]) {
      if (row.status === 'succeeded') succeeded += row.amount_cents ?? 0;
      if (row.status === 'pending') pending += 1;
    }
    succeededPaymentsCents = succeeded;
    pendingPaymentsCount = pending;
  }

  // Support tickets
  let openTickets: number | null = null;
  let supportAvailable = false;
  const urgentTickets: {
    id: string;
    subject: string;
    priority: string;
    created_at: string;
  }[] = [];
  if (ticketsRes.status === 'fulfilled' && !ticketsRes.value.error) {
    supportAvailable = true;
    const rows = (ticketsRes.value.data ?? []) as {
      id: string;
      subject: string;
      status: string;
      priority: string;
      created_at: string;
    }[];
    openTickets = rows.length;
    urgentTickets.push(
      ...rows.filter((t) => t.priority === 'urgent' || t.priority === 'high'),
    );
  }

  // Attention items
  const attentionItems: OverviewAttentionItem[] = [];

  if (providersAvailable) {
    const pendingList = providerRows
      .filter((p) => p.approval_status === 'pending')
      .sort(
        (a, b) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
      );

    for (const provider of pendingList.slice(0, 6)) {
      attentionItems.push({
        id: `pending-${provider.id}`,
        kind: 'pending_provider',
        title: provider.business_name,
        detail: 'Provider application awaiting credential review',
        to: '/providers/applications',
        timestamp: provider.created_at,
        priority: 'high',
      });
    }

    if (
      publicProvidersRes.status === 'fulfilled' &&
      !publicProvidersRes.value.error
    ) {
      const unpublishedApproved = providerRows.filter(
        (p) =>
          p.approval_status === 'approved' && publishedMap.get(p.id) !== true,
      );
      for (const provider of unpublishedApproved.slice(0, 4)) {
        attentionItems.push({
          id: `unpub-${provider.id}`,
          kind: 'unpublished_provider',
          title: provider.business_name,
          detail: publishedMap.has(provider.id)
            ? 'Approved provider listing is currently unpublished'
            : 'Approved provider has no public profile yet',
          to: '/providers',
          timestamp: provider.reviewed_at ?? provider.updated_at,
          priority: 'medium',
        });
      }
    }
  }

  if (refundsRes.status === 'fulfilled' && !refundsRes.value.error) {
    for (const r of (refundsRes.value.data ?? []) as {
      id: string;
      amount_cents: number;
      created_at: string;
    }[]) {
      attentionItems.push({
        id: `refund-${r.id}`,
        kind: 'pending_refund',
        title: 'Refund request awaiting review',
        detail: `$${(r.amount_cents / 100).toFixed(2)} refund requires admin review`,
        to: '/payments',
        timestamp: r.created_at,
        priority: 'high',
      });
    }
  }

  for (const t of urgentTickets.slice(0, 4)) {
    attentionItems.push({
      id: `ticket-${t.id}`,
      kind: 'open_support',
      title: t.subject,
      detail: `${t.priority.toUpperCase()} priority support ticket open`,
      to: '/support',
      timestamp: t.created_at,
      priority: 'high',
    });
  }

  if (catalogAvailable && activeCategories === 0) {
    attentionItems.push({
      id: 'empty-catalog',
      kind: 'empty_catalog',
      title: 'No active service categories',
      detail: 'Providers need at least one active category before publishing',
      to: '/services',
      timestamp: null,
      priority: 'medium',
    });
  }

  // Activity feed (combines audit_logs when available + real provider/role timestamps)
  const activityItems: OverviewActivityItem[] = [];

  if (auditRes.status === 'fulfilled' && !auditRes.value.error) {
    for (const log of (auditRes.value.data ?? []) as {
      id: string;
      action: string;
      entity_type: string;
      summary: string;
      created_at: string;
    }[]) {
      activityItems.push({
        id: `audit-${log.id}`,
        kind: 'audit_event',
        title: log.summary,
        detail: `Audit · ${log.action}`,
        timestamp: log.created_at,
        to:
          log.entity_type === 'case'
            ? '/cases'
            : log.entity_type === 'provider_profile'
              ? '/providers'
              : log.entity_type === 'invoice' || log.entity_type === 'quote'
                ? '/quotes'
                : log.entity_type === 'payment' || log.entity_type === 'refund'
                  ? '/payments'
                  : '/settings',
      });
    }
  }

  if (providersAvailable) {
    for (const provider of providerRows.slice(0, 8)) {
      if (provider.reviewed_at && provider.approval_status !== 'pending') {
        activityItems.push({
          id: `prov-rev-${provider.id}`,
          kind: 'provider_reviewed',
          title: provider.business_name,
          detail: `Provider marked ${formatStatusLabel(provider.approval_status).toLowerCase()}`,
          timestamp: provider.reviewed_at,
          to: '/providers',
        });
      } else {
        activityItems.push({
          id: `prov-sub-${provider.id}`,
          kind: 'provider_submitted',
          title: provider.business_name,
          detail: 'Provider application submitted for review',
          timestamp: provider.created_at,
          to: '/providers/applications',
        });
      }
    }
  }

  if (recentRolesRes.status === 'fulfilled' && !recentRolesRes.value.error) {
    const roleRows = (recentRolesRes.value.data ?? []) as RoleRow[];
    const profileIds = Array.from(new Set(roleRows.map((r) => r.profile_id)));
    const profileMap = new Map<string, ProfileSummaryRow>();

    if (profileIds.length > 0) {
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, full_name, country_code')
        .in('id', profileIds);
      for (const p of (profilesData ?? []) as ProfileSummaryRow[]) {
        profileMap.set(p.id, p);
      }
    }

    for (const roleRow of roleRows) {
      const profile = profileMap.get(roleRow.profile_id);
      const displayName = profile?.full_name?.trim() || 'New account';
      const countrySuffix = profile?.country_code
        ? ` · ${profile.country_code}`
        : '';
      activityItems.push({
        id: `role-${roleRow.role}-${roleRow.profile_id}`,
        kind:
          roleRow.role === 'provider'
            ? 'provider_role_granted'
            : 'client_registered',
        title: displayName,
        detail:
          roleRow.role === 'provider'
            ? `Provider role granted${countrySuffix}`
            : `Client account registered${countrySuffix}`,
        timestamp: roleRow.granted_at,
        to: roleRow.role === 'provider' ? '/providers' : '/clients',
      });
    }
  }

  activityItems.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );

  return {
    metrics: {
      totalClients,
      totalProviders,
      pendingProviders,
      approvedProviders,
      suspendedProviders,
      publishedProviders,
      activeCategories,
      activeCases,
      upcomingBookings,
      pendingQuotes,
      succeededPaymentsCents,
      pendingPaymentsCount,
      openTickets,
    },
    casePipeline,
    attentionItems,
    activityItems: activityItems.slice(0, 12),
    errors,
    fetchedAt: new Date().toISOString(),
    clientsAvailable,
    providersAvailable,
    catalogAvailable,
    casesAvailable,
    bookingsAvailable,
    quotesAvailable,
    paymentsAvailable,
    supportAvailable,
  };
}

export async function searchAdminOverview(
  rawQuery: string,
): Promise<SearchResponse> {
  const query = rawQuery.trim().replace(/[%_,()]/g, '');
  if (query.length < 2) {
    return { results: [], error: null };
  }

  const pattern = `%${query}%`;

  const [providersRes, profilesRes, categoriesRes, casesRes] =
    await Promise.allSettled([
      supabase
        .from('provider_profiles')
        .select('id, business_name, approval_status')
        .ilike('business_name', pattern)
        .limit(5),
      supabase
        .from('profiles')
        .select('id, full_name, country_code')
        .ilike('full_name', pattern)
        .limit(5),
      supabase
        .from('service_categories')
        .select('id, name, is_active')
        .ilike('name', pattern)
        .limit(4),
      supabase
        .from('cases')
        .select('id, case_number, title, status')
        .or(`title.ilike.${pattern},case_number.ilike.${pattern}`)
        .limit(5),
    ]);

  const results: SearchResultItem[] = [];
  let hadError = false;

  if (casesRes.status === 'fulfilled' && !casesRes.value.error) {
    for (const row of (casesRes.value.data ?? []) as {
      id: string;
      case_number: string;
      title: string;
      status: string;
    }[]) {
      results.push({
        id: `case-${row.id}`,
        entity: 'case',
        title: `${row.case_number} · ${row.title}`,
        subtitle: `Case · ${row.status.replace(/_/g, ' ')}`,
        to: '/cases',
      });
    }
  }

  if (providersRes.status === 'fulfilled' && !providersRes.value.error) {
    for (const row of (providersRes.value.data ?? []) as Pick<
      ProviderRow,
      'id' | 'business_name' | 'approval_status'
    >[]) {
      results.push({
        id: `provider-${row.id}`,
        entity: 'provider',
        title: row.business_name,
        subtitle: `Provider · ${formatStatusLabel(row.approval_status)}`,
        to:
          row.approval_status === 'pending'
            ? '/providers/applications'
            : '/providers',
      });
    }
  } else {
    hadError = true;
  }

  if (profilesRes.status === 'fulfilled' && !profilesRes.value.error) {
    for (const row of (profilesRes.value.data ?? []) as ProfileSummaryRow[]) {
      if (!row.full_name?.trim()) continue;
      results.push({
        id: `client-${row.id}`,
        entity: 'client',
        title: row.full_name.trim(),
        subtitle: row.country_code ? `Account · ${row.country_code}` : 'Account',
        to: '/clients',
      });
    }
  } else {
    hadError = true;
  }

  if (categoriesRes.status === 'fulfilled' && !categoriesRes.value.error) {
    for (const row of (categoriesRes.value.data ?? []) as Pick<
      CategoryRow,
      'id' | 'name' | 'is_active'
    >[]) {
      results.push({
        id: `category-${row.id}`,
        entity: 'category',
        title: row.name,
        subtitle: row.is_active ? 'Active service category' : 'Inactive category',
        to: '/services',
      });
    }
  } else {
    hadError = true;
  }

  return {
    results,
    error:
      hadError && results.length === 0
        ? 'Search could not complete right now.'
        : null,
  };
}
