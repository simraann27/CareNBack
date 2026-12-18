import { Info } from 'lucide-react';
import { Reveal, RevealGrid, RevealItem } from '@/components/common/MotionPrimitives';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { HOW_IT_WORKS_STEPS } from '@/features/public-website/data/journey';

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="border-b border-[#E4DCCE] bg-[#F3EDE3]/60 py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <Reveal>
            <SectionHeading
              eyebrow="Step-by-Step Process"
              title="Your Journey, Clearly Coordinated."
              description="A transparent five-step coordination flow designed so you understand your options, inclusions, and itemized costs before committing."
            />
          </Reveal>
          <p className="inline-flex items-start gap-2 rounded-sm border border-[#E4DCCE] bg-[#FAF7F2] px-4 py-3 text-xs leading-relaxed text-[#4A5A65] lg:max-w-xs">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-[#1F5E5B]"
              aria-hidden="true"
            />
            <span>
              Provider availability, appointment windows, and travel
              arrangements are subject to confirmation.
            </span>
          </p>
        </div>

        {/* Connected 5-step timeline */}
        <div className="relative mt-14">
          <div
            aria-hidden="true"
            className="absolute left-0 right-0 top-6 hidden h-px bg-[#D7CCBA] lg:block"
          />

          <RevealGrid className="grid gap-8 lg:grid-cols-5 lg:gap-6">
            {HOW_IT_WORKS_STEPS.map((item, index) => (
              <RevealItem key={item.step}>
                <article className="glass-card relative flex h-full flex-col rounded-md border p-6 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#B58E4C]/70 hover:shadow-md lg:pt-8">
                  <div className="mb-4 flex items-center gap-3 lg:mb-5">
                    <span className="relative z-10 inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#10222E] bg-[#10222E] font-serif text-lg font-medium text-[#FAF7F2]">
                      {item.step}
                    </span>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B58E4C]">
                      Step {index + 1}
                    </span>
                  </div>

                  <h3
                    id={index === 0 ? 'how-it-works-heading' : undefined}
                    className="font-serif text-2xl font-medium text-[#10222E]"
                  >
                    {item.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#4A5A65]">
                    {item.description}
                  </p>
                </article>
              </RevealItem>
            ))}
          </RevealGrid>
        </div>
      </div>
    </section>
  );
}
