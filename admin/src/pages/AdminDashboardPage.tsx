import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  CreditCard,
  Database,
  FileSpreadsheet,
  FolderKanban,
  Inbox,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { Link, useOutletContext } from 'react-router-dom';
import { OverviewNotifications } from '@/components/overview/OverviewNotifications';
import { OverviewSearch } from '@/components/overview/OverviewSearch';
import { useAuth } from '@/hooks/useAuth';
import { formatCurrencyCents, formatRelativeTime } from '@/lib/format';
import { EDITORIAL_EASE } from '@/lib/motion';
import {
  fetchOverviewData,
  type OverviewActivityItem,
  type OverviewData,
} from '@/lib/overviewApi';
import { CASE_STATUS_OPTIONS } from '@/types/database';

type AdminOutletContext = {
  adminName?: string | null;
};

function formatGreeting(date: Date): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatFullDate(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

function formatSyncTime(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso));
}

function activityIcon(kind: OverviewActivityItem['kind']) {
  switch (kind) {
    case 'provider_submitted':
      return ClipboardCheck;
    case 'provider_reviewed':
      return Building2;
    case 'provider_role_granted':
      return UserCheck;
    case 'audit_event':
      return ShieldCheck;
    default:
      return UserPlus;
  }
}

function formatMetric(value: number | null, loading: boolean): string {
  if (loading) return '…';
  if (value === null) return '—';
  return value.toLocaleString('en-US');
}

export function AdminDashboardPage() {
  const { session } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const outletContext = useOutletContext<AdminOutletContext | null>();

  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fatalError, setFatalError] = useState<string | null>(null);
  const [schemaOpen, setSchemaOpen] = useState(false);
  const inFlightRef = useRef(false);

  const now = useMemo(() => new Date(), []);
  const rawName = outletContext?.adminName?.trim() || session?.user.email || '';
  const firstName = rawName.includes('@')
    ? rawName.split('@')[0]
    : rawName.split(/\s+/)[0] || 'Administrator';

  const loadOverview = useCallback(async (isRefresh = false) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setFatalError(null);

    try {
      const result = await fetchOverviewData();
      setData(result);
    } catch (error) {
      setFatalError(
        error instanceof Error
          ? error.message
          : 'Unable to load operations overview.',
      );
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview(false);
  }, [loadOverview]);

  const metrics = data?.metrics;
  const attentionItems = data?.attentionItems ?? [];
  const activityItems = data?.activityItems ?? [];
  const sectionErrors = data?.errors ?? [];
  const pendingProviderCount = metrics?.pendingProviders ?? 0;

  const entryMotion = prefersReducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 10 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.4, ease: EDITORIAL_EASE },
      };

  const missingGroups = [
    !data?.casesAvailable && 'cases',
    !data?.bookingsAvailable && 'bookings',
    !data?.quotesAvailable && 'quotes',
    !data?.paymentsAvailable && 'payments',
    !data?.supportAvailable && 'support_tickets',
  ].filter((x): x is string => Boolean(x));

  const kpis = [
    {
      id: 'clients',
      label: 'Total Clients',
      value: formatMetric(metrics?.totalClients ?? null, loading),
      note:
        !loading && !data?.clientsAvailable
          ? 'Unavailable'
          : 'Registered accounts',
      state:
        !loading && data?.clientsAvailable
          ? ('live' as const)
          : loading
            ? ('loading' as const)
            : ('error' as const),
      to: '/clients',
    },
    {
      id: 'cases',
      label: 'Active Cases',
      value: formatMetric(metrics?.activeCases ?? null, loading),
      note:
        loading
          ? 'Loading…'
          : data?.casesAvailable
            ? 'In coordination'
            : 'Run migration 0003',
      state: data?.casesAvailable
        ? ('live' as const)
        : loading
          ? ('loading' as const)
          : ('pending_schema' as const),
      to: '/cases',
    },
    {
      id: 'provider_apps',
      label: 'Provider Applications',
      value: formatMetric(metrics?.pendingProviders ?? null, loading),
      note:
        !loading && !data?.providersAvailable
          ? 'Unavailable'
          : pendingProviderCount > 0
            ? 'Awaiting review'
            : 'Queue clear',
      state:
        !loading && data?.providersAvailable
          ? pendingProviderCount > 0
            ? ('attention' as const)
            : ('live' as const)
          : loading
            ? ('loading' as const)
            : ('error' as const),
      to: '/providers/applications',
    },
    {
      id: 'approved_providers',
      label: 'Providers',
      value: formatMetric(metrics?.totalProviders ?? null, loading),
      note:
        !loading && !data?.providersAvailable
          ? 'Unavailable'
          : `${metrics?.approvedProviders ?? 0} approved · ${metrics?.suspendedProviders ?? 0} suspended`,
      state:
        !loading && data?.providersAvailable
          ? ('live' as const)
          : loading
            ? ('loading' as const)
            : ('error' as const),
      to: '/providers',
    },
    {
      id: 'bookings',
      label: 'Upcoming Bookings',
      value: formatMetric(metrics?.upcomingBookings ?? null, loading),
      note: loading
        ? 'Loading…'
        : data?.bookingsAvailable
          ? 'Scheduled ahead'
          : 'Run migration 0003',
      state: data?.bookingsAvailable
        ? ('live' as const)
        : loading
          ? ('loading' as const)
          : ('pending_schema' as const),
      to: '/bookings',
    },
    {
      id: 'quotes',
      label: 'Pending Quotes',
      value: formatMetric(metrics?.pendingQuotes ?? null, loading),
      note: loading
        ? 'Loading…'
        : data?.quotesAvailable
          ? 'Awaiting approval'
          : 'Run migration 0003',
      state: data?.quotesAvailable
        ? ('live' as const)
        : loading
          ? ('loading' as const)
          : ('pending_schema' as const),
      to: '/quotes',
    },
  ];

  return (
    <div className="space-y-8" aria-label="Agency admin overview">
      {/* 1. Welcome Header */}
      <m.header
        {...entryMotion}
        className="flex flex-col gap-5 border-b border-[#E5DDD0] pb-6 lg:flex-row lg:items-end lg:justify-between dark:border-white/10"
      >
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B35C43] dark:text-[#DC8A72]">
            {formatFullDate(now)}
          </p>
          <h1 className="mt-2 font-serif text-3xl font-medium tracking-[-0.02em] text-[#1C2428] sm:text-[2.4rem] sm:leading-[1.1] dark:text-[#F4EFE6]">
            {formatGreeting(now)}, {firstName}
          </h1>
          <p className="mt-1.5 text-[13.5px] text-[#5C666C] dark:text-[#9AAAB6]">
            Operations desk summary · Delhi NCR concierge coordination
            {data?.fetchedAt ? (
              <span className="tabular-nums text-[#7C868C] dark:text-[#788996]">
                {' '}
                · Updated {formatSyncTime(data.fetchedAt)}
              </span>
            ) : null}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap">
          <OverviewSearch />
          <OverviewNotifications items={attentionItems} loading={loading} />
          <button
            type="button"
            onClick={() => void loadOverview(true)}
            disabled={loading || refreshing}
            aria-label="Refresh overview data"
            title="Refresh overview"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#E2D8C8] bg-[#FDFBF7] text-[#2F3A40] transition-colors hover:border-[#CFC1AE] hover:bg-[#F3EDE3] hover:text-[#1C2428] disabled:cursor-not-allowed disabled:opacity-55 dark:border-white/12 dark:bg-[#121F29] dark:text-[#C4D0D7] dark:hover:border-white/25 dark:hover:bg-[#172835] dark:hover:text-[#F4EFE6]"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </m.header>

      {fatalError || sectionErrors.length > 0 ? (
        <div
          role="alert"
          className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[#B84A39]/30 bg-[#F9EAE6] px-4 py-3 text-[13px] text-[#7D2C20] dark:border-[#DF8A7A]/30 dark:bg-[#2E1A18] dark:text-[#F4C4BC]"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="font-medium">
                {fatalError ??
                  `Some data sources could not be read: ${sectionErrors.map((e) => e.section).join(', ')}.`}
              </p>
              {!fatalError && sectionErrors[0]?.message ? (
                <p className="mt-0.5 text-xs opacity-85">
                  {sectionErrors[0].message}
                </p>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadOverview(true)}
            className="cursor-pointer rounded-md border border-[#B84A39]/35 px-3 py-1 text-xs font-semibold transition-colors hover:bg-[#B84A39]/10 dark:border-[#DF8A7A]/35"
          >
            Retry
          </button>
        </div>
      ) : null}

      {/* 2. Primary KPI Strip */}
      <section aria-label="Key operational metrics">
        <div className="overflow-hidden rounded-xl border border-[#E5DDD0] bg-[#FDFBF7] dark:border-white/10 dark:bg-[#111E28]">
          <div className="grid grid-cols-2 divide-x divide-y divide-[#ECE4D7] sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0 dark:divide-white/8">
            {kpis.map((kpi) => (
              <Link
                key={kpi.id}
                to={kpi.to}
                className="group flex flex-col justify-between p-5 transition-colors hover:bg-[#F6F0E6]/70 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#B35C43] dark:hover:bg-white/[0.03]"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#667076] dark:text-[#90A0AC]">
                  {kpi.label}
                </p>
                <div className="mt-4">
                  <p
                    className={`tabular-nums font-serif text-[2rem] font-medium leading-none ${
                      kpi.state === 'pending_schema'
                        ? 'text-[#A29A8E] dark:text-[#5C6D79]'
                        : kpi.state === 'attention'
                          ? 'text-[#B35C43] dark:text-[#DC8A72]'
                          : 'text-[#1C2428] dark:text-[#F4EFE6]'
                    }`}
                  >
                    {kpi.value}
                  </p>
                  <p
                    className={`mt-2 flex items-center gap-1.5 text-[11.5px] ${
                      kpi.state === 'attention'
                        ? 'font-medium text-[#B35C43] dark:text-[#DC8A72]'
                        : kpi.state === 'pending_schema'
                          ? 'text-[#877F74] dark:text-[#6B7C88]'
                          : 'text-[#5E686E] dark:text-[#96A5B0]'
                    }`}
                  >
                    {kpi.state === 'attention' ? (
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-[#B35C43] dark:bg-[#DC8A72]"
                        aria-hidden="true"
                      />
                    ) : null}
                    <span className="truncate">{kpi.note}</span>
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Secondary Row: Payments & Support Overview */}
      <div className="grid gap-4 md:grid-cols-2">
        <Link
          to="/payments"
          className="group flex items-center justify-between gap-4 rounded-xl border border-[#E5DDD0] bg-[#FDFBF7] px-5 py-4 transition-colors hover:border-[#B35C43]/50 dark:border-white/10 dark:bg-[#111E28] dark:hover:border-[#DC8A72]/50"
        >
          <div className="flex items-center gap-3.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2D8C8] bg-[#FAF7F2] text-[#B35C43] dark:border-white/10 dark:bg-white/5 dark:text-[#DC8A72]">
              <CreditCard className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#667076] dark:text-[#90A0AC]">
                Verified Payments Collected
              </p>
              <p className="tabular-nums mt-0.5 font-serif text-2xl font-medium text-[#1C2428] dark:text-[#F4EFE6]">
                {loading
                  ? '…'
                  : data?.paymentsAvailable
                    ? formatCurrencyCents(metrics?.succeededPaymentsCents ?? 0)
                    : '—'}
              </p>
            </div>
          </div>
          <span className="text-xs text-[#667076] dark:text-[#96A5B0]">
            {loading
              ? ''
              : data?.paymentsAvailable
                ? `${metrics?.pendingPaymentsCount ?? 0} pending`
                : 'Migration 0003 pending'}
          </span>
        </Link>

        <Link
          to="/support"
          className="group flex items-center justify-between gap-4 rounded-xl border border-[#E5DDD0] bg-[#FDFBF7] px-5 py-4 transition-colors hover:border-[#B35C43]/50 dark:border-white/10 dark:bg-[#111E28] dark:hover:border-[#DC8A72]/50"
        >
          <div className="flex items-center gap-3.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2D8C8] bg-[#FAF7F2] text-[#B35C43] dark:border-white/10 dark:bg-white/5 dark:text-[#DC8A72]">
              <Inbox className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#667076] dark:text-[#90A0AC]">
                Active Support Tickets
              </p>
              <p className="tabular-nums mt-0.5 font-serif text-2xl font-medium text-[#1C2428] dark:text-[#F4EFE6]">
                {loading
                  ? '…'
                  : data?.supportAvailable
                    ? (metrics?.openTickets ?? 0).toLocaleString('en-US')
                    : '—'}
              </p>
            </div>
          </div>
          <span className="text-xs text-[#667076] dark:text-[#96A5B0]">
            {loading
              ? ''
              : data?.supportAvailable
                ? 'Open / in progress'
                : 'Migration 0003 pending'}
          </span>
        </Link>
      </div>

      {/* 3. Case Pipeline (8 Required Stages) */}
      <section
        aria-labelledby="case-pipeline-heading"
        className="rounded-xl border border-[#E5DDD0] bg-[#FDFBF7] p-5 sm:p-6 dark:border-white/10 dark:bg-[#111E28]"
      >
        <div className="flex flex-col gap-2 border-b border-[#EFE7DA] pb-4 sm:flex-row sm:items-end sm:justify-between dark:border-white/8">
          <div>
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#7A8287] dark:text-[#899AA6]">
              Coordination Lifecycle
            </p>
            <h2
              id="case-pipeline-heading"
              className="mt-1 font-serif text-2xl font-medium text-[#1C2428] dark:text-[#F4EFE6]"
            >
              Case Pipeline
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            {!loading && !data?.casesAvailable ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2D8C8] bg-[#FAF7F2] px-3 py-1 font-medium text-[#6B6358] dark:border-white/10 dark:bg-white/5 dark:text-[#A4B3BE]">
                <Database className="h-3 w-3 opacity-80" aria-hidden="true" />
                <span>Awaiting migration 0003</span>
              </span>
            ) : null}
            <Link
              to="/cases"
              className="inline-flex items-center gap-1 font-semibold text-[#B35C43] underline-offset-4 hover:underline dark:text-[#DC8A72]"
            >
              <span>Open cases</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
          {CASE_STATUS_OPTIONS.map((stage, index) => {
            const count = data?.casePipeline
              ? data.casePipeline[stage.value]
              : null;
            return (
              <Link
                key={stage.value}
                to="/cases"
                className="flex flex-col justify-between rounded-lg border border-[#ECE4D7] bg-[#FAF7F2]/75 p-3.5 transition-colors hover:border-[#B35C43]/45 dark:border-white/8 dark:bg-[#0D171F]/70 dark:hover:border-[#DC8A72]/45"
              >
                <span className="tabular-nums text-[10px] font-semibold tracking-[0.14em] text-[#8B8378] dark:text-[#667885]">
                  0{index + 1}
                </span>
                <div className="mt-3">
                  <p
                    className={`tabular-nums font-serif text-2xl font-medium leading-none ${
                      count === null
                        ? 'text-[#A29A8E] dark:text-[#556672]'
                        : count > 0
                          ? 'text-[#1C2428] dark:text-[#F4EFE6]'
                          : 'text-[#8B8378] dark:text-[#6B7C88]'
                    }`}
                  >
                    {loading ? '…' : count === null ? '—' : count}
                  </p>
                  <p className="mt-2 text-[11.5px] font-medium leading-snug text-[#3D474D] dark:text-[#B8C5CE]">
                    {stage.label}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Main Split Grid: Attention + Quick Actions */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section
          aria-labelledby="attention-heading"
          className="flex flex-col rounded-xl border border-[#E5DDD0] bg-[#FDFBF7] p-5 sm:p-6 lg:col-span-7 dark:border-white/10 dark:bg-[#111E28]"
        >
          <div className="flex items-end justify-between gap-4 border-b border-[#EFE7DA] pb-4 dark:border-white/8">
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#7A8287] dark:text-[#899AA6]">
                Requires Attention
              </p>
              <h2
                id="attention-heading"
                className="mt-1 font-serif text-2xl font-medium text-[#1C2428] dark:text-[#F4EFE6]"
              >
                Pending Tasks
              </h2>
            </div>
            {!loading && attentionItems.length > 0 ? (
              <span className="tabular-nums rounded-full bg-[#F6EAE4] px-2.5 py-0.5 text-[11px] font-semibold text-[#9E4A33] dark:bg-[#B35C43]/25 dark:text-[#E8A592]">
                {attentionItems.length} open
              </span>
            ) : null}
          </div>

          <div className="mt-4 flex-1">
            {loading ? (
              <div className="space-y-3" aria-busy="true">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="h-14 animate-pulse rounded-lg bg-[#F2ECE2] dark:bg-white/6"
                  />
                ))}
              </div>
            ) : attentionItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#DFD5C5] bg-[#FAF7F2]/60 px-6 py-10 text-center dark:border-white/12 dark:bg-[#0D171F]/40">
                <CheckCircle2
                  className="h-5 w-5 text-[#2E6B5E] dark:text-[#6BC4B3]"
                  aria-hidden="true"
                />
                <p className="mt-3 font-serif text-xl font-medium text-[#1C2428] dark:text-[#F4EFE6]">
                  Your queue is clear
                </p>
                <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#667076] dark:text-[#8E9EA9]">
                  No pending provider reviews, unpublished listings, refunds, or
                  urgent support tickets require attention right now.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#EFE7DA] dark:divide-white/8">
                {attentionItems.map((item) => (
                  <li key={item.id}>
                    <Link
                      to={item.to}
                      className="group -mx-2 flex items-center justify-between gap-4 rounded-lg px-2 py-3.5 transition-colors hover:bg-[#F6F0E6] dark:hover:bg-white/[0.04]"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <span
                          className={`mt-2 h-2 w-2 shrink-0 rounded-full ${
                            item.priority === 'high'
                              ? 'bg-[#B35C43] dark:bg-[#DC8A72]'
                              : 'bg-[#9A6024] dark:bg-[#E0B174]'
                          }`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-medium text-[#1C2428] dark:text-[#F4EFE6]">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-xs text-[#667076] dark:text-[#96A5B0]">
                            {item.detail}
                            {item.timestamp
                              ? ` · ${formatRelativeTime(item.timestamp)}`
                              : ''}
                          </p>
                        </div>
                      </div>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-[#8B9398] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#B35C43] dark:group-hover:text-[#DC8A72]"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section
          aria-labelledby="quick-actions-heading"
          className="flex flex-col rounded-xl border border-[#E5DDD0] bg-[#FDFBF7] p-5 sm:p-6 lg:col-span-5 dark:border-white/10 dark:bg-[#111E28]"
        >
          <div className="border-b border-[#EFE7DA] pb-4 dark:border-white/8">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#7A8287] dark:text-[#899AA6]">
              Workflows
            </p>
            <h2
              id="quick-actions-heading"
              className="mt-1 font-serif text-2xl font-medium text-[#1C2428] dark:text-[#F4EFE6]"
            >
              Quick Actions
            </h2>
          </div>

          <div className="mt-4 space-y-2.5">
            <Link
              to="/providers/applications"
              className="group flex items-center justify-between gap-3 rounded-lg bg-[#1C2428] px-4 py-3.5 text-[#FAF7F2] transition-colors hover:bg-[#B35C43] dark:bg-[#E7DEC9] dark:text-[#10222E] dark:hover:bg-[#DC8A72] dark:hover:text-[#0B1319]"
            >
              <div className="flex items-center gap-3">
                <ClipboardCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-[13.5px] font-semibold leading-tight">
                    Review provider applications
                  </p>
                  <p className="mt-0.5 text-[11.5px] opacity-75">
                    {pendingProviderCount > 0
                      ? `${pendingProviderCount} awaiting approval`
                      : 'Open review workspace'}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>

            <Link
              to="/cases"
              className="group flex items-center justify-between gap-3 rounded-lg border border-[#E2D8C8] bg-[#FAF7F2] px-4 py-3.5 text-[#1C2428] transition-colors hover:border-[#B35C43]/55 hover:bg-[#F4EDE2] dark:border-white/10 dark:bg-[#0D171F] dark:text-[#F4EFE6] dark:hover:border-[#DC8A72]/50 dark:hover:bg-white/[0.06]"
            >
              <div className="flex items-center gap-3">
                <FolderKanban className="h-4 w-4 shrink-0 text-[#B35C43] dark:text-[#DC8A72]" aria-hidden="true" />
                <div>
                  <p className="text-[13.5px] font-semibold leading-tight">
                    Open client cases
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-[#667076] dark:text-[#8E9EA9]">
                    Create, assign &amp; track journeys
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#8A9398] transition-transform group-hover:translate-x-0.5 group-hover:text-[#B35C43] dark:group-hover:text-[#DC8A72]" aria-hidden="true" />
            </Link>

            <Link
              to="/quotes"
              className="group flex items-center justify-between gap-3 rounded-lg border border-[#E2D8C8] bg-[#FAF7F2] px-4 py-3.5 text-[#1C2428] transition-colors hover:border-[#B35C43]/55 hover:bg-[#F4EDE2] dark:border-white/10 dark:bg-[#0D171F] dark:text-[#F4EFE6] dark:hover:border-[#DC8A72]/50 dark:hover:bg-white/[0.06]"
            >
              <div className="flex items-center gap-3">
                <FileSpreadsheet className="h-4 w-4 shrink-0 text-[#B35C43] dark:text-[#DC8A72]" aria-hidden="true" />
                <div>
                  <p className="text-[13.5px] font-semibold leading-tight">
                    Create quote
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-[#667076] dark:text-[#8E9EA9]">
                    Itemized agency fees &amp; estimates
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#8A9398] transition-transform group-hover:translate-x-0.5 group-hover:text-[#B35C43] dark:group-hover:text-[#DC8A72]" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>

      {/* Recent Activity */}
      <section
        aria-labelledby="recent-activity-heading"
        className="rounded-xl border border-[#E5DDD0] bg-[#FDFBF7] p-5 sm:p-6 dark:border-white/10 dark:bg-[#111E28]"
      >
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#EFE7DA] pb-4 dark:border-white/8">
          <div>
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#7A8287] dark:text-[#899AA6]">
              Operational Log
            </p>
            <h2
              id="recent-activity-heading"
              className="mt-1 font-serif text-2xl font-medium text-[#1C2428] dark:text-[#F4EFE6]"
            >
              Recent Activity
            </h2>
          </div>
          <Link
            to="/settings"
            className="text-xs font-semibold text-[#B35C43] underline-offset-4 hover:underline dark:text-[#DC8A72]"
          >
            View audit logs →
          </Link>
        </div>

        <div className="mt-4">
          {loading ? (
            <div className="space-y-3" aria-busy="true">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-12 animate-pulse rounded-lg bg-[#F2ECE2] dark:bg-white/6"
                />
              ))}
            </div>
          ) : activityItems.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#DFD5C5] bg-[#FAF7F2]/60 px-6 py-9 text-center dark:border-white/12 dark:bg-[#0D171F]/40">
              <p className="font-serif text-xl font-medium text-[#1C2428] dark:text-[#F4EFE6]">
                No recorded activity yet
              </p>
              <p className="mt-1 text-xs text-[#667076] dark:text-[#8E9EA9]">
                New registrations, provider reviews, and audit events appear here
                automatically.
              </p>
            </div>
          ) : (
            <ol className="divide-y divide-[#EFE7DA] dark:divide-white/8">
              {activityItems.map((item) => {
                const Icon = activityIcon(item.kind);
                return (
                  <li key={item.id}>
                    <Link
                      to={item.to}
                      className="group -mx-2 flex items-center justify-between gap-4 rounded-lg px-2 py-3 transition-colors hover:bg-[#F6F0E6] dark:hover:bg-white/[0.04]"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span className="inline-flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-md border border-[#E5DDD0] bg-[#FAF7F2] text-[#4A555B] transition-colors group-hover:border-[#B35C43]/40 group-hover:text-[#B35C43] dark:border-white/10 dark:bg-white/5 dark:text-[#A4B3BE] dark:group-hover:border-[#DC8A72]/40 dark:group-hover:text-[#DC8A72]">
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[13.5px] font-medium text-[#1C2428] dark:text-[#F4EFE6]">
                            {item.title}
                          </p>
                          <p className="truncate text-xs text-[#667076] dark:text-[#96A5B0]">
                            {item.detail}
                          </p>
                        </div>
                      </div>
                      <time
                        dateTime={item.timestamp}
                        className="tabular-nums shrink-0 text-[11.5px] text-[#7A848A] dark:text-[#80919E]"
                      >
                        {formatRelativeTime(item.timestamp)}
                      </time>
                    </Link>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </section>

      {/* Collapsible Schema Coverage Note */}
      <section className="rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] dark:border-white/10 dark:bg-[#0D171F]">
        <button
          type="button"
          onClick={() => setSchemaOpen((prev) => !prev)}
          aria-expanded={schemaOpen}
          className="flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-[#F3EDE3]/70 dark:hover:bg-white/[0.03]"
        >
          <span className="inline-flex items-center gap-2 text-xs font-medium text-[#525D63] dark:text-[#9AAAB6]">
            <ShieldCheck
              className="h-4 w-4 text-[#2E6B5E] dark:text-[#6BC4B3]"
              aria-hidden="true"
            />
            <span>
              {missingGroups.length === 0
                ? 'All dashboard tables connected · private medical records excluded'
                : `Schema status: ${missingGroups.join(', ')} pending migrations (supabase/migrations/)`}
            </span>
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[#7A848A] transition-transform duration-200 ${
              schemaOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        <AnimatePresence initial={false}>
          {schemaOpen ? (
            <m.div
              initial={
                prefersReducedMotion ? { opacity: 1 } : { opacity: 0, height: 0 }
              }
              animate={{ opacity: 1, height: 'auto' }}
              exit={
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }
              }
              transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
              className="overflow-hidden border-t border-[#E5DDD0] px-5 py-4 text-xs leading-relaxed text-[#525D63] dark:border-white/8 dark:text-[#9AAAB6]"
            >
              <p>
                Check database access and migration history before applying changes. Private medical records remain
                excluded from this overview.
              </p>
            </m.div>
          ) : null}
        </AnimatePresence>
      </section>
    </div>
  );
}
