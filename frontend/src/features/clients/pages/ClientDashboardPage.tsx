import { useJourney, stage } from '../api/useJourney';
import {
  ArrowRight,
  CalendarDays,
  CircleHelp,
  CreditCard,
  FileText,
  HeartPulse,
  Map,
  UserRound,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { DashboardWelcome } from '@/features/clients/components/DashboardWelcome';
import {
  PortalErrorState,
  PortalLoadingState,
} from '@/features/clients/components/PortalStateCard';
import { useClientPortal } from '@/features/clients/context/ClientPortalContext';

const PORTAL_SHORTCUTS = [
  {
    title: 'My Journey',
    description: 'Track care milestones and your confirmed itinerary.',
    to: '/portal/client/journey',
    icon: Map,
  },
  {
    title: 'Services',
    description: 'View requested services and explore coordination categories.',
    to: '/portal/client/services',
    icon: HeartPulse,
  },
  {
    title: 'Bookings',
    description: 'Check pending and confirmed medical or travel appointments.',
    to: '/portal/client/bookings',
    icon: CalendarDays,
  },
  {
    title: 'Documents',
    description: 'Upload and manage medical records and travel documents securely.',
    to: '/portal/client/documents',
    icon: FileText,
  },
  {
    title: 'Payments',
    description: 'Review itemized quotes, invoices, and fee receipts.',
    to: '/portal/client/payments',
    icon: CreditCard,
  },
  {
    title: 'Profile',
    description: 'Manage your contact, patient, and travel preference details.',
    to: '/portal/client/profile',
    icon: UserRound,
  },
  {
    title: 'Support',
    description: 'Review coordinator assignment status and agency support details.',
    to: '/portal/client/support',
    icon: CircleHelp,
  },
] as const;

export function ClientDashboardPage() {
  const { data, error } = useJourney();
  const current = data?.cases[0];
  const { session } = useAuth();
  const { profile, clientDetails, profileLoading, profileError, reloadProfile } = useClientPortal();

  const profileFullName = profile?.full_name?.trim();
  const metadataFullName = session?.user.user_metadata?.full_name;
  const resolvedFullName =
    profileFullName ||
    (typeof metadataFullName === 'string' && metadataFullName.trim()
      ? metadataFullName.trim()
      : null);
  const firstName = resolvedFullName ? resolvedFullName.split(/\s+/)[0] : null;

  const profileIncomplete =
    !profileLoading &&
    profile !== null &&
    (!profile.full_name?.trim() ||
      !profile.phone?.trim() ||
      !profile.country_code?.trim() ||
      !clientDetails?.care_recipient ||
      !clientDetails?.country_of_residence?.trim());

  return (
    <div className="min-w-0 space-y-5 [overflow-wrap:anywhere] sm:space-y-8" aria-label="Client portal overview">
      <DashboardWelcome
        firstName={firstName}
        hasActiveCase={!!current && !['cancelled', 'followup_completed'].includes(current.status)}
      />

      {profileLoading ? <PortalLoadingState label="Loading your account summary…" /> : null}

      {profileError ? (
        <PortalErrorState
          message="We could not load your account summary right now."
          onRetry={() => void reloadProfile()}
        />
      ) : null}

      {/* Clean customer-facing case status card */}
      <section
        aria-labelledby="case-status-heading"
        className="rounded-2xl border border-[#E4DCCE] bg-[#FDFBF7] p-6 shadow-xs sm:p-8 dark:border-white/10 dark:bg-[#13222F]"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#1F5E5B] dark:text-[#4CA9A3]">
              Care Status
            </p>
            <h2
              id="case-status-heading"
              className="mt-2 font-serif text-2xl font-medium text-[#10222E] dark:text-[#F4EFE6]"
            >
              {error
                ? 'Journey unavailable'
                : !data
                  ? 'Loading...'
                  : current
                    ? stage(current.status)
                    : data.inquiries.length
                      ? 'Inquiry ' + data.inquiries[0].status
                      : 'No active case yet'}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4A5A65] dark:text-[#A9B7C2]">
              {current && (
                <span className="block">
                  {current.case_number} - {current.coordinator || 'Awaiting assignment'}
                </span>
              )}
              <Link to="/portal/client/inquiry" className="underline">
                New inquiry
              </Link>{' '}
              or{' '}
              <Link className="underline" to="/portal/client/journey">
                track a request
              </Link>
            </p>
          </div>

          {profileIncomplete ? (
            <Link
              to="/portal/client/profile"
              className="inline-flex w-fit shrink-0 items-center gap-2 rounded-xl border border-[#B58E4C]/40 bg-[#F3EAD9]/80 px-4 py-2 text-xs font-semibold text-[#5C441B] transition-colors hover:bg-[#F3EAD9] dark:border-[#D4B275]/35 dark:bg-[#B58E4C]/20 dark:text-[#E8CFA1]"
            >
              <span>Complete profile details</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </section>

      {/* Portal Shortcuts */}
      <section aria-labelledby="shortcuts-heading">
        <h2
          id="shortcuts-heading"
          className="font-serif text-2xl font-medium text-[#10222E] dark:text-[#F4EFE6]"
        >
          Portal Sections
        </h2>

        <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] gap-4">
          {PORTAL_SHORTCUTS.map(({ title, description, to, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="group flex flex-col justify-between rounded-2xl border border-[#E4DCCE] bg-[#FDFBF7] p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1F5E5B]/50 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5E5B] dark:border-white/10 dark:bg-[#13222F] dark:hover:border-[#4CA9A3]/50"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#DCE7E4]/75 text-[#1F5E5B] transition-colors group-hover:bg-[#1F5E5B] group-hover:text-[#FAF7F2] dark:bg-[#1F5E5B]/25 dark:text-[#96DDD8] dark:group-hover:bg-[#4CA9A3] dark:group-hover:text-[#0B151D]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <ArrowRight
                    className="h-4 w-4 text-[#7A898E] transition-transform group-hover:translate-x-0.5 group-hover:text-[#1F5E5B] dark:group-hover:text-[#4CA9A3]"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="mt-4 font-serif text-xl font-medium text-[#10222E] dark:text-[#F4EFE6]">
                  {title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#4A5A65] dark:text-[#A9B7C2]">
                  {description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
