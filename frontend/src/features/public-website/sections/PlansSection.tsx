import { Check, Info } from 'lucide-react';
import { Reveal, RevealGrid, RevealItem } from '@/components/common/MotionPrimitives';
import { SectionTransition } from '@/components/common/SectionDecor';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SectionHeading } from '@/components/ui/SectionHeading';
import {
  CONCIERGE_PLANS,
  PLAN_DISCLOSURES,
} from '@/features/public-website/data/plans';

type PlansSectionProps = {
  onSelectPlan: (planName: string) => void;
};

export function PlansSection({ onSelectPlan }: PlansSectionProps) {
  return (
    <section
      id="plans"
      aria-labelledby="plans-heading"
      className="bg-editorial-sage relative overflow-hidden pt-16 sm:pt-20"
    >
      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="Concierge Packages"
            title="Choose the Support That Fits Your Journey"
            titleId="plans-heading"
            description="Transparent Phase 1 coordination packages structured around how much pre-departure and on-ground assistance you prefer."
            align="center"
          />
        </Reveal>

        <RevealGrid className="mt-14 grid gap-7 lg:grid-cols-3 lg:items-stretch">
          {CONCIERGE_PLANS.map((plan) => {
            const isPopular = Boolean(plan.highlighted);
            return (
              <RevealItem key={plan.id}>
                <article
                  className={`flex h-full flex-col justify-between rounded-2xl border p-8 transition-all duration-300 ${
                    isPopular
                      ? 'glass-card border-[#1F5E5B]/60 shadow-[0_18px_40px_-16px_rgba(31,94,91,0.22)] ring-1 ring-[#1F5E5B]/20 hover:-translate-y-1 hover:shadow-xl dark:border-[#4CA9A3]/55 dark:ring-[#4CA9A3]/25'
                      : 'card-elevated hover:-translate-y-1 hover:border-[#B58E4C]/70 hover:shadow-lg dark:hover:border-[#D4B275]/45'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="font-serif text-2xl font-semibold uppercase tracking-wide text-[#10222E] dark:text-[#F4EFE6]">
                        {plan.name}
                      </h3>
                      {isPopular ? (
                        <Badge variant="teal">Most Comprehensive</Badge>
                      ) : null}
                    </div>

                    <div className="mt-5 pb-4">
                      <p className="font-serif text-4xl font-medium text-[#10222E] dark:text-[#F4EFE6]">
                        {plan.priceLabel}
                      </p>
                      <p className="mt-1 text-xs font-medium uppercase tracking-[0.14em] text-[#1F5E5B] dark:text-[#4CA9A3]">
                        {plan.priceCaption}
                      </p>
                      <p className="mt-4 text-sm leading-relaxed text-[#4A5A65] dark:text-[#A9B7C2]">
                        {plan.summary}
                      </p>
                    </div>

                    <ul className="mt-4 space-y-3">
                      {plan.inclusions.map((inclusion) => (
                        <li
                          key={inclusion}
                          className="flex items-start gap-2.5 text-sm text-[#10222E] dark:text-[#E7E0D4]"
                        >
                          <Check
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#1F5E5B] dark:text-[#4CA9A3]"
                            aria-hidden="true"
                          />
                          <span>{inclusion}</span>
                        </li>
                      ))}
                    </ul>

                    {plan.footnote ? (
                      <p className="mt-5 rounded-xl bg-[#EFE7D9]/75 px-4 py-3 text-xs leading-relaxed text-[#4A5A65] dark:bg-[#192D3E] dark:text-[#A9B7C2]">
                        {plan.footnote}
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-8 pt-2">
                    <Button
                      variant={isPopular ? 'accent' : 'primary'}
                      size="md"
                      className="w-full"
                      onClick={() => onSelectPlan(plan.name)}
                    >
                      Discuss Your Plan
                    </Button>
                  </div>
                </article>
              </RevealItem>
            );
          })}
        </RevealGrid>

        {/* Transparent Fee & Scope Disclosures */}
        <Reveal delay={0.1}>
          <aside
            aria-label="Pricing and fee disclosures"
            className="glass-card mt-10 rounded-2xl border p-6"
          >
            <div className="flex items-start gap-3">
              <Info
                className="mt-0.5 h-5 w-5 shrink-0 text-[#1F5E5B] dark:text-[#4CA9A3]"
                aria-hidden="true"
              />
              <div>
                <h4 className="font-sans text-sm font-semibold text-[#10222E] dark:text-[#F4EFE6]">
                  Important Pricing &amp; Inclusion Notes
                </h4>
                <ul className="mt-2 grid gap-2 text-xs leading-relaxed text-[#4A5A65] md:grid-cols-3 md:gap-6 dark:text-[#A9B7C2]">
                  {PLAN_DISCLOSURES.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </div>
            </div>
          </aside>
        </Reveal>
      </div>

      <SectionTransition
        variant="arch"
        fillClassName="fill-[#F8F2E7] dark:fill-[#101E2A]"
      />
    </section>
  );
}
