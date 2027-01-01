import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';

type DashboardWelcomeProps = {
  firstName: string | null;
  hasActiveCase: boolean;
};

export function DashboardWelcome({
  firstName,
  hasActiveCase,
}: DashboardWelcomeProps) {
  return (
    <section
      aria-labelledby="dashboard-title"
      className="relative overflow-hidden rounded-3xl bg-[#10222E] px-6 py-7 text-[#FAF7F2] shadow-lg sm:px-8 sm:py-9"
    >
      <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border border-[#D4B275]/20" />
      <div className="pointer-events-none absolute -right-2 -top-10 h-44 w-44 rounded-full border border-[#D4B275]/20" />
      <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.17em] text-[#D4B275]">
            Your care journey
          </p>
          <h1
            id="dashboard-title"
            className="mt-3 font-serif text-3xl font-medium leading-tight sm:text-4xl"
          >
            {firstName ? `Welcome back, ${firstName}` : 'Welcome back'}
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#D6DDE2] sm:text-base">
            {hasActiveCase
              ? 'Review your active coordination status, confirmed appointments, and recent updates.'
              : 'Manage your profile details, review available service categories, and check upcoming coordination updates here.'}
          </p>
        </div>

        <Link
          to="/portal/client/journey"
          className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-white/20 px-4 py-2.5 text-sm font-medium transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4B275] sm:w-fit"
        >
          <span>View journey</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
