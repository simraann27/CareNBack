import { ArrowDown, ArrowRight, Info } from 'lucide-react';
import { Reveal, RevealGrid, RevealItem } from '@/components/common/MotionPrimitives';
import { SectionTransition } from '@/components/common/SectionDecor';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { HOW_IT_WORKS_STEPS } from '@/features/public-website/data/journey';

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="bg-editorial-ivory relative overflow-hidden pt-16 sm:pt-20"
    >
      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <Reveal>
            <SectionHeading
              eyebrow="Step-by-Step Process"
              title="Your Journey, Clearly Coordinated."
              titleId="how-it-works-heading"
              description="A transparent five-step coordination flow designed so you understand your options, inclusions, and itemized costs before committing."
            />
          </Reveal>
          <p className="glass-card inline-flex items-start gap-2.5 rounded-2xl border px-5 py-4 text-xs leading-relaxed text-[#4A5A65] lg:max-w-xs dark:text-[#A9B7C2]">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-[#1F5E5B] dark:text-[#4CA9A3]"
              aria-hidden="true"
            />
            <span>
              Provider availability, appointment windows, and travel
              arrangements are subject to confirmation.
            </span>
          </p>
        </div>

        {/* Connected 5-step Timeline */}
        <div className="relative mt-16">
          {/* Desktop horizontal timeline rail connecting step nodes */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[10%] right-[10%] top-6 hidden h-0.5 bg-linear-to-r from-[#1F5E5B]/30 via-[#B58E4C]/55 to-[#1F5E5B]/30 lg:block dark:from-[#4CA9A3]/30 dark:via-[#D4B275]/55 dark:to-[#4CA9A3]/30"
          />

          {/* Mobile / Tablet vertical timeline rail */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-10 left-6 top-6 w-0.5 bg-linear-to-b from-[#1F5E5B]/35 via-[#B58E4C]/50 to-[#1F5E5B]/35 lg:hidden dark:from-[#4CA9A3]/35 dark:via-[#D4B275]/50 dark:to-[#4CA9A3]/35"
          />

          <RevealGrid className="grid gap-8 lg:grid-cols-5 lg:gap-5">
            {HOW_IT_WORKS_STEPS.map((item, index) => {
              const isLast = index === HOW_IT_WORKS_STEPS.length - 1;
              return (
                <RevealItem key={item.step}>
                  <article className="group relative flex h-full gap-5 pl-0 lg:flex-col lg:items-center lg:gap-0 lg:text-center">
                    {/* Connected Numbered Indicator Node */}
                    <div className="relative z-10 flex shrink-0 flex-col items-center lg:w-full lg:flex-row lg:justify-center">
                      <span className="inline-flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#FAF7F2] bg-[#10222E] font-serif text-lg font-semibold text-[#FAF7F2] shadow-md ring-2 ring-[#B58E4C]/35 transition-transform duration-300 group-hover:scale-105 dark:border-[#0E1B26] dark:bg-[#E7DEC9] dark:text-[#0B151D] dark:ring-[#D4B275]/45">
                        {item.step}
                      </span>

                      {/* Directional arrow between desktop timeline nodes */}
                      {!isLast ? (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -right-4 hidden h-6 w-6 items-center justify-center rounded-full border border-[#E4DCCE] bg-[#FAF7F2] text-[#1F5E5B] shadow-xs lg:inline-flex dark:border-white/15 dark:bg-[#13222F] dark:text-[#4CA9A3]"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      ) : null}

                      {/* Mobile vertical directional arrow */}
                      {!isLast ? (
                        <span
                          aria-hidden="true"
                          className="mt-3 inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#E4DCCE] bg-[#FAF7F2] text-[#1F5E5B] shadow-xs lg:hidden dark:border-white/15 dark:bg-[#13222F] dark:text-[#4CA9A3]"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </span>
                      ) : null}
                    </div>

                    {/* Step Content Surface connected to the node */}
                    <div className="glass-card flex-1 rounded-2xl border p-5 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:border-[#B58E4C]/65 group-hover:shadow-md lg:mt-6 lg:w-full lg:p-6 dark:group-hover:border-[#D4B275]/45">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B58E4C] dark:text-[#D4B275]">
                        Step {index + 1}
                      </p>
                      <h3 className="mt-2 font-serif text-xl font-medium text-[#10222E] sm:text-2xl dark:text-[#F4EFE6]">
                        {item.title}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-[#4A5A65] dark:text-[#A9B7C2]">
                        {item.description}
                      </p>
                    </div>
                  </article>
                </RevealItem>
              );
            })}
          </RevealGrid>
        </div>
      </div>

      <SectionTransition
        variant="wave"
        fillClassName="fill-[#F1F6F3] dark:fill-[#0E1D25]"
      />
    </section>
  );
}
