import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';

type DashboardWelcomeProps = {
  fullName: string | null;
  firstName: string | null;
  email: string | null;
  hasActiveCase: boolean;
};

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function getInitials(fullName: string | null, email: string | null): string {
  if (fullName) {
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
  }
  if (email) {
    return email.slice(0, 2).toUpperCase();
  }
  return 'CB';
}

export function DashboardWelcome({
  fullName,
  firstName,
  email,
  hasActiveCase,
}: DashboardWelcomeProps) {
  const greeting = getGreeting();
  const initials = getInitials(fullName, email);

  return (
    <header className="border-b border-[#E5DDD0] pb-7 dark:border-white/10">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B35C43] dark:text-[#DC8A72]">
            Client Concierge Desk
          </p>
          <h1
            id="dashboard-title"
            className="mt-2.5 font-serif text-3xl font-medium tracking-tight text-[#1E2528] sm:text-4xl dark:text-[#F4EFE6]"
          >
            {firstName ? `${greeting}, ${firstName}` : `${greeting}`}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5B6469] dark:text-[#A9B7C2]">
            {hasActiveCase
              ? 'Review your active coordination status, upcoming schedule, and latest updates from your Care & Back desk.'
              : 'Prepare your personal details, medical travel documents, and preferences ahead of concierge coordination in Delhi NCR.'}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm font-semibold">
            <Link className="rounded-xl bg-[#1F5E5B] px-4 py-3 text-white hover:bg-[#164946]" to="/portal/client/journey">View journey</Link>
            <Link className="underline underline-offset-4" to="/portal/client/inquiry">New inquiry</Link>
          </div>
        </div>

        <Link
          to="/portal/client/profile"
          aria-label="Open your client profile"
          className="group inline-flex w-fit max-w-full shrink-0 items-center gap-3.5 rounded-lg border border-[#E5DDD0] bg-[#FDFBF7] px-3.5 py-2.5 transition-colors hover:border-[#B35C43]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B35C43] dark:border-white/12 dark:bg-[#13222F] dark:hover:border-[#DC8A72]/60"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#B35C43]/25 bg-[#F6EAE4] font-serif text-base font-semibold text-[#8E432E] dark:border-[#DC8A72]/30 dark:bg-[#B35C43]/20 dark:text-[#F0B29F]"
          >
            {initials}
          </span>
          <div className="min-w-0 text-left">
            <p className="max-w-[170px] truncate text-sm font-medium text-[#1E2528] dark:text-[#F4EFE6]">
              {fullName || 'Client Profile'}
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-[#697277] transition-colors group-hover:text-[#B35C43] dark:text-[#A9B7C2] dark:group-hover:text-[#DC8A72]">
              <span>View profile</span>
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </p>
          </div>
        </Link>
      </div>
    </header>
  );
}
