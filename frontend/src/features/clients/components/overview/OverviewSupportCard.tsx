import { ArrowRight, Mail, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';

export function OverviewSupportCard() {
  return (
    <section
      aria-labelledby="support-section-heading"
      className="flex flex-col justify-between rounded-lg border border-[#E5DDD0] bg-[#FDFBF7] p-6 sm:p-7 dark:border-white/10 dark:bg-[#13222F]"
    >
      <div>
        <div className="border-b border-[#EDE6DA] pb-4 dark:border-white/10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B35C43] dark:text-[#DC8A72]">
            Concierge Desk
          </p>
          <h2
            id="support-section-heading"
            className="mt-1.5 font-serif text-2xl font-medium text-[#1E2528] dark:text-[#F4EFE6]"
          >
            Support &amp; coordinator
          </h2>
        </div>

        <div className="mt-5 rounded-md border border-[#EDE6DA] bg-[#FAF7F2] p-4 dark:border-white/10 dark:bg-white/[0.03]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#697277] dark:text-[#A9B7C2]">
            Assigned coordinator
          </p>
          <p className="mt-1 text-sm font-medium text-[#1E2528] dark:text-[#F4EFE6]">
            Not yet assigned
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#5B6469] dark:text-[#A9B7C2]">
            An agency coordinator is assigned only after your care inquiry has
            been submitted and reviewed by Care &amp; Back.
          </p>
        </div>

        <dl className="mt-5 space-y-3 text-xs text-[#5B6469] dark:text-[#A9B7C2]">
          <div className="flex items-center gap-2.5">
            <Mail
              className="h-3.5 w-3.5 shrink-0 text-[#B35C43] dark:text-[#DC8A72]"
              aria-hidden="true"
            />
            <dt className="sr-only">Concierge email</dt>
            <dd>concierge@careandback.example</dd>
          </div>
          <div className="flex items-center gap-2.5">
            <MapPin
              className="h-3.5 w-3.5 shrink-0 text-[#B35C43] dark:text-[#DC8A72]"
              aria-hidden="true"
            />
            <dt className="sr-only">Coordination region</dt>
            <dd>Delhi NCR, India · Non-clinical travel coordination</dd>
          </div>
        </dl>
      </div>

      <div className="mt-6 border-t border-[#EDE6DA] pt-4 dark:border-white/10">
        <Link
          to="/portal/client/support"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B35C43] transition-colors hover:text-[#8E432E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B35C43] dark:text-[#DC8A72] dark:hover:text-[#F0B29F]"
        >
          <span>Open support &amp; outreach details</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
