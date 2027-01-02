import { useJourney } from '../api/useJourney';
import { CircleHelp, Mail, MapPin, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PortalPageHeader } from '@/features/clients/components/PortalPageHeader';

export function ClientSupportPage() {
  const { data, error: journeyError } = useJourney();
  return (
    <div className="space-y-8">
      <PortalPageHeader
        eyebrow="Concierge Assistance"
        title="Support"
        description="Check your coordinator assignment status and review how to reach the Care & Back concierge team."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Coordinator assignment status */}
        <section
          aria-labelledby="coordinator-status-heading"
          className="rounded-2xl border border-[#E4DCCE] bg-[#FDFBF7] p-6 shadow-xs sm:p-7 dark:border-white/10 dark:bg-[#13222F]"
        >
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DCE7E4]/75 text-[#1F5E5B] dark:bg-[#1F5E5B]/25 dark:text-[#96DDD8]">
              <CircleHelp className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="coordinator-status-heading"
                className="font-serif text-2xl font-medium text-[#10222E] dark:text-[#F4EFE6]"
              >
                Assigned coordinator
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4A5A65] dark:text-[#A9B7C2]">
                {journeyError
                  ? 'Unable to load coordinators.'
                  : !data
                    ? 'Loading...'
                    : data.cases.length
                      ? data.cases.map((c) => (
                          <span className="block" key={c.id}>
                            {c.case_number} - {c.coordinator || 'Awaiting assignment'}
                          </span>
                        ))
                      : 'Coordinators are assigned after inquiry review.'}
              </p>
            </div>
          </div>
        </section>

        {/* Agency support scope & contact info */}
        <section
          aria-labelledby="agency-support-heading"
          className="rounded-2xl border border-[#E4DCCE] bg-[#FDFBF7] p-6 shadow-xs sm:p-7 dark:border-white/10 dark:bg-[#13222F]"
        >
          <h2
            id="agency-support-heading"
            className="font-serif text-2xl font-medium text-[#10222E] dark:text-[#F4EFE6]"
          >
            Agency coordination scope
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#4A5A65] dark:text-[#A9B7C2]">
            Care &amp; Back supports US-based patients and accompanying family members with
            non-clinical healthcare and travel coordination in Delhi NCR, India.
          </p>

          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex items-start gap-2.5 text-[#4A5A65] dark:text-[#A9B7C2]">
              <Mail
                className="mt-0.5 h-4 w-4 shrink-0 text-[#1F5E5B] dark:text-[#4CA9A3]"
                aria-hidden="true"
              />
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#F4EFE6]">
                  Care coordination
                </dt>
                <dd className="mt-0.5">
                  <Link to="/portal/client/inquiry" className="underline">
                    Submit an inquiry
                  </Link>
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5 text-[#4A5A65] dark:text-[#A9B7C2]">
              <MapPin
                className="mt-0.5 h-4 w-4 shrink-0 text-[#1F5E5B] dark:text-[#4CA9A3]"
                aria-hidden="true"
              />
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#F4EFE6]">
                  Supported destination
                </dt>
                <dd className="mt-0.5">Delhi NCR, India</dd>
              </div>
            </div>
          </dl>

          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#E4DCCE] bg-[#F3EDE3]/70 px-4 py-3 text-xs leading-relaxed text-[#4A5A65] dark:border-white/10 dark:bg-white/5 dark:text-[#A9B7C2]">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-[#1F5E5B] dark:text-[#4CA9A3]"
              aria-hidden="true"
            />
            <span>
              Care &amp; Back does not provide medical advice, diagnosis, or clinical treatment.
              Keep your{' '}
              <Link
                to="/portal/client/profile"
                className="font-semibold text-[#1F5E5B] underline dark:text-[#4CA9A3]"
              >
                profile contact details
              </Link>{' '}
              up to date for outreach.
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
