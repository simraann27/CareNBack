import { ArrowRight, Check } from 'lucide-react';
import { Link } from 'react-router-dom';

type MilestoneState = 'completed' | 'pending' | 'awaiting';

type JourneyMilestone = {
  id: string;
  title: string;
  detail: string;
  state: MilestoneState;
};

type OverviewCareJourneyProps = {
  status: string;
  caseNumber?: string;
  personalProfileComplete: boolean;
  patientDetailsComplete: boolean;
  uploadedDocumentsCount: number;
};

export function OverviewCareJourney({
  status, caseNumber,
  personalProfileComplete,
  patientDetailsComplete,
  uploadedDocumentsCount,
}: OverviewCareJourneyProps) {
  const milestones: JourneyMilestone[] = [
    {
      id: 'personal-profile',
      title: 'Personal contact details',
      detail: personalProfileComplete
        ? 'Name, phone number, and country on file.'
        : 'Add your full name, phone number, and country code.',
      state: personalProfileComplete ? 'completed' : 'pending',
    },
    {
      id: 'patient-preferences',
      title: 'Patient & travel preferences',
      detail: patientDetailsComplete
        ? 'Care recipient and residence details saved.'
        : 'Specify whether care is for you or a family member.',
      state: patientDetailsComplete ? 'completed' : 'pending',
    },
    {
      id: 'supporting-documents',
      title: 'Medical & travel documents',
      detail:
        uploadedDocumentsCount > 0
          ? `${uploadedDocumentsCount} supporting file${uploadedDocumentsCount === 1 ? '' : 's'} uploaded securely.`
          : 'Upload medical reports or passport copies when ready.',
      state: uploadedDocumentsCount > 0 ? 'completed' : 'pending',
    },
    {
      id: 'case-coordination',
      title: 'Concierge case',
      detail: caseNumber ? 'Case ' + caseNumber : 'Your coordinator opens a case after reviewing your inquiry.',
      state: caseNumber ? 'completed' : 'awaiting',
    },
  ];

  const nextAction = !personalProfileComplete || !patientDetailsComplete
    ? {
        label: 'Complete your profile details',
        to: '/portal/client/profile',
      }
    : uploadedDocumentsCount === 0
      ? {
          label: 'Upload initial documents',
          to: '/portal/client/documents',
        }
      : {
          label: 'Review care journey',
          to: '/portal/client/journey',
        };

  return (
    <section
      aria-labelledby="care-journey-heading"
      className="flex flex-col justify-between rounded-lg border border-[#E5DDD0] bg-[#FDFBF7] p-6 sm:p-7 dark:border-white/10 dark:bg-[#13222F]"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDE6DA] pb-4 dark:border-white/10">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B35C43] dark:text-[#DC8A72]">
              My Care Journey
            </p>
            <h2
              id="care-journey-heading"
              className="mt-1.5 font-serif text-2xl font-medium text-[#1E2528] dark:text-[#F4EFE6]"
            >
              {caseNumber ? 'Case ' + caseNumber : 'Care preparation'}
            </h2>
          </div>

          <span className="inline-flex items-center rounded-md border border-[#E5DDD0] bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-medium text-[#4A5257] dark:border-white/15 dark:bg-white/5 dark:text-[#D5DEE3]">
            {status}
          </span>
        </div>

        <ol className="mt-5 divide-y divide-[#EDE6DA] dark:divide-white/10">
          {milestones.map((milestone, index) => (
            <li
              key={milestone.id}
              className="flex items-start gap-3.5 py-3.5 first:pt-0 last:pb-0"
            >
              <span
                aria-hidden="true"
                className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold ${
                  milestone.state === 'completed'
                    ? 'border-[#B35C43] bg-[#B35C43] text-[#FAF7F2] dark:border-[#DC8A72] dark:bg-[#DC8A72] dark:text-[#10222E]'
                    : milestone.state === 'pending'
                      ? 'border-[#B35C43]/50 bg-[#F6EAE4] text-[#8E432E] dark:border-[#DC8A72]/50 dark:bg-[#B35C43]/20 dark:text-[#F0B29F]'
                      : 'border-[#D8CFC0] bg-transparent text-[#7A8287] dark:border-white/20 dark:text-[#8E9CA5]'
                }`}
              >
                {milestone.state === 'completed' ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  index + 1
                )}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-[#1E2528] dark:text-[#F4EFE6]">
                    {milestone.title}
                  </p>
                  <span className="text-[11px] text-[#697277] dark:text-[#A9B7C2]">
                    {milestone.state === 'completed'
                      ? 'Ready'
                      : milestone.state === 'pending'
                        ? 'Pending'
                        : 'Not started'}
                  </span>
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-[#5B6469] dark:text-[#A9B7C2]">
                  {milestone.detail}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#EDE6DA] pt-4 dark:border-white/10">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#697277] dark:text-[#A9B7C2]">
            Next pending action
          </p>
          <p className="mt-0.5 text-sm font-medium text-[#1E2528] dark:text-[#F4EFE6]">
            {nextAction.label}
          </p>
        </div>

        <Link
          to={nextAction.to}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#B35C43] bg-[#B35C43] px-3.5 py-2 text-xs font-semibold text-[#FAF7F2] transition-colors hover:bg-[#9E4C35] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B35C43] dark:border-[#DC8A72] dark:bg-[#DC8A72] dark:text-[#10222E] dark:hover:bg-[#E79E88]"
        >
          <span>Continue</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
