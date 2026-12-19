import type { ReactNode } from 'react';
import { BriefcaseMedical, CreditCard, FileLock2, UserRound } from 'lucide-react';
import { previewServices } from '@/features/clients/data/dashboardPreview';

export function DashboardResources() {
  return (
    <>
      <section
        id="services"
        aria-labelledby="services-title"
        className="rounded-2xl border border-[#E4DCCE] bg-[#FDFBF7] p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-[#13222F]"
      >
        <div className="flex items-center gap-3">
          <ResourceIcon tone="teal"><BriefcaseMedical aria-hidden="true" /></ResourceIcon>
          <div>
            <Eyebrow>Coordinated around you</Eyebrow>
            <h2 id="services-title" className="mt-1 font-serif text-xl font-medium text-[#10222E] dark:text-[#F4EFE6]">
              Your services
            </h2>
          </div>
        </div>
        <ul className="mt-4 space-y-3">
          {previewServices.map((service) => (
            <li key={service.title} className="rounded-xl bg-[#F3EDE3]/70 px-4 py-3 dark:bg-white/5">
              <p className="text-sm font-medium text-[#10222E] dark:text-[#F4EFE6]">{service.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-[#657680] dark:text-[#A9B7C2]">{service.detail}</p>
            </li>
          ))}
        </ul>
      </section>

      <section
        id="documents"
        aria-labelledby="documents-title"
        className="rounded-2xl border border-[#E4DCCE] bg-[#FDFBF7] p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-[#13222F]"
      >
        <div className="flex items-center gap-3">
          <ResourceIcon tone="gold"><FileLock2 aria-hidden="true" /></ResourceIcon>
          <div>
            <Eyebrow tone="gold">Private and secure</Eyebrow>
            <h2 id="documents-title" className="mt-1 font-serif text-xl font-medium text-[#10222E] dark:text-[#F4EFE6]">
              Documents
            </h2>
          </div>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-[#657680] dark:text-[#A9B7C2]">
          Your secure document area will appear here when document handling is available. No files are stored in this preview.
        </p>
      </section>

      <section
        id="payments"
        aria-labelledby="payments-title"
        className="rounded-2xl border border-[#E4DCCE] bg-[#FDFBF7] p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-[#13222F]"
      >
        <div className="flex items-center gap-3">
          <ResourceIcon tone="neutral"><CreditCard aria-hidden="true" /></ResourceIcon>
          <div>
            <Eyebrow tone="neutral">Clear cost information</Eyebrow>
            <h2 id="payments-title" className="mt-1 font-serif text-xl font-medium text-[#10222E] dark:text-[#F4EFE6]">
              Payments
            </h2>
          </div>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-[#657680] dark:text-[#A9B7C2]">
          Payment details will be shown here when a reviewed quote is available. No payment actions are enabled in this preview.
        </p>
      </section>

      <section
        id="profile"
        aria-labelledby="profile-title"
        className="rounded-2xl border border-[#E4DCCE] bg-[#FDFBF7] p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-[#13222F]"
      >
        <div className="flex items-center gap-3">
          <ResourceIcon tone="teal"><UserRound aria-hidden="true" /></ResourceIcon>
          <div>
            <Eyebrow>Account details</Eyebrow>
            <h2 id="profile-title" className="mt-1 font-serif text-xl font-medium text-[#10222E] dark:text-[#F4EFE6]">
              Profile
            </h2>
          </div>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-[#657680] dark:text-[#A9B7C2]">
          Profile management will be available in a later release. Contact your coordinator if your details need updating.
        </p>
      </section>
    </>
  );
}

function ResourceIcon({ children, tone }: { children: ReactNode; tone: 'teal' | 'gold' | 'neutral' }) {
  const toneClass = {
    teal: 'bg-[#DCE7E4] text-[#1F5E5B] dark:bg-[#1F5E5B]/25 dark:text-[#4CA9A3]',
    gold: 'bg-[#F3EAD9] text-[#8A682E] dark:bg-[#B58E4C]/20 dark:text-[#D4B275]',
    neutral: 'bg-[#F3EDE3] text-[#4A5A65] dark:bg-white/5 dark:text-[#A9B7C2]',
  }[tone];

  return (
    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${toneClass}`}>
      {children}
    </span>
  );
}

function Eyebrow({ children, tone = 'teal' }: { children: ReactNode; tone?: 'teal' | 'gold' | 'neutral' }) {
  const toneClass = {
    teal: 'text-[#1F5E5B] dark:text-[#4CA9A3]',
    gold: 'text-[#8A682E] dark:text-[#D4B275]',
    neutral: 'text-[#657680] dark:text-[#A9B7C2]',
  }[tone];

  return <p className={`text-[10px] font-semibold uppercase tracking-[0.17em] ${toneClass}`}>{children}</p>;
}
