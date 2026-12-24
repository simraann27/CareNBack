import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

type ActionItem = {
  title: string;
  description: string;
  to: string;
  cta: string;
};

type OverviewNextStepsProps = {
  personalProfileComplete: boolean;
  patientDetailsComplete: boolean;
  uploadedDocumentsCount: number;
};

export function OverviewNextSteps({
  personalProfileComplete,
  patientDetailsComplete,
  uploadedDocumentsCount,
}: OverviewNextStepsProps) {
  const actions: ActionItem[] = [];

  if (!personalProfileComplete) {
    actions.push({
      title: 'Complete personal contact details',
      description:
        'Add your full name, phone number, and country code so our concierge desk can reach you reliably.',
      to: '/portal/client/profile',
      cta: 'Update personal details',
    });
  }

  if (!patientDetailsComplete) {
    actions.push({
      title: 'Add patient & travel preferences',
      description:
        'Confirm who is seeking care, country of residence, preferred language, and travel notes.',
      to: '/portal/client/profile',
      cta: 'Add preferences',
    });
  }

  if (uploadedDocumentsCount === 0) {
    actions.push({
      title: 'Upload medical or travel documents',
      description:
        'Store recent medical reports, prescriptions, or passport copies securely for future coordination.',
      to: '/portal/client/documents',
      cta: 'Upload documents',
    });
  } else {
    actions.push({
      title: 'Manage uploaded documents',
      description: `Review your ${uploadedDocumentsCount} stored file${uploadedDocumentsCount === 1 ? '' : 's'} or add additional reports.`,
      to: '/portal/client/documents',
      cta: 'Open documents',
    });
  }

  actions.push({
    title: 'Explore available service categories',
    description:
      'Review Care & Back medical, airport transfer, accommodation, and personal assistance offerings.',
    to: '/portal/client/services',
    cta: 'Browse services',
  });

  const visibleActions = actions.slice(0, 3);

  return (
    <section
      aria-labelledby="next-steps-heading"
      className="rounded-lg border border-[#E5DDD0] bg-[#FDFBF7] p-6 sm:p-7 dark:border-white/10 dark:bg-[#13222F]"
    >
      <div className="border-b border-[#EDE6DA] pb-4 dark:border-white/10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B35C43] dark:text-[#DC8A72]">
          Recommended Actions
        </p>
        <h2
          id="next-steps-heading"
          className="mt-1.5 font-serif text-2xl font-medium text-[#1E2528] dark:text-[#F4EFE6]"
        >
          Next steps
        </h2>
      </div>

      <ul className="mt-4 divide-y divide-[#EDE6DA] dark:divide-white/10">
        {visibleActions.map((action) => (
          <li key={action.title} className="py-4 first:pt-1 last:pb-0">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#1E2528] dark:text-[#F4EFE6]">
                  {action.title}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#5B6469] dark:text-[#A9B7C2]">
                  {action.description}
                </p>
              </div>
              <Link
                to={action.to}
                className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-md border border-[#D8CFC0] bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#1E2528] transition-colors hover:border-[#B35C43] hover:text-[#B35C43] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B35C43] dark:border-white/15 dark:bg-white/5 dark:text-[#F4EFE6] dark:hover:border-[#DC8A72] dark:hover:text-[#DC8A72]"
              >
                <span>{action.cta}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
