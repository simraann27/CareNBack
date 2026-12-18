import { useState } from 'react';
import { CalendarClock, CheckCircle2, Eye, FileCheck2 } from 'lucide-react';
import { Reveal } from '@/components/common/MotionPrimitives';
import {
  SectionTransition,
  SubtleDotPattern,
} from '@/components/common/SectionDecor';
import { Badge } from '@/components/ui/Badge';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SAMPLE_JOURNEY_STAGES } from '@/features/public-website/data/journey';
import { EDITORIAL_MEDIA } from '@/features/public-website/data/media';

const STATUS_BADGE_MAP = {
  Completed: 'teal',
  'In Progress': 'champagne',
  'Awaiting Review': 'champagne',
  Scheduled: 'neutral',
} as const;

export function ClientJourneySection() {
  const [selectedStageId, setSelectedStageId] = useState(
    SAMPLE_JOURNEY_STAGES[0].id,
  );

  const activeStage =
    SAMPLE_JOURNEY_STAGES.find((stage) => stage.id === selectedStageId) ??
    SAMPLE_JOURNEY_STAGES[0];

  return (
    <section
      id="journey-preview"
      aria-labelledby="journey-preview-heading"
      className="bg-editorial-cream relative overflow-hidden pt-16 sm:pt-20"
    >
      <SubtleDotPattern className="pointer-events-none absolute -left-4 bottom-24 hidden h-36 w-36 rounded-2xl opacity-45 lg:block" />
      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8">
        <div className="grid items-start gap-12 lg:grid-cols-12">
          {/* Left editorial narrative & desktop image */}
          <div className="lg:col-span-5">
            <Reveal>
              <Badge variant="champagne">
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Illustrative Sample Interface
              </Badge>
              <div className="mt-4">
                <SectionHeading
                  eyebrow="Client Visibility"
                  title="Informed at Every Milestone, From Inquiry to Return."
                  titleId="journey-preview-heading"
                  description="Once your case is active in our upcoming client portal, you can follow clear coordination milestones rather than piecing together scattered emails."
                />
              </div>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="group relative mt-8 overflow-hidden rounded-2xl border border-[#E4DCCE]/85 bg-[#FAF7F2] shadow-md dark:border-white/15 dark:bg-[#13222F]">
                <img
                  src={EDITORIAL_MEDIA.conciergeDesk.src}
                  srcSet={EDITORIAL_MEDIA.conciergeDesk.srcSet}
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  width={EDITORIAL_MEDIA.conciergeDesk.width}
                  height={EDITORIAL_MEDIA.conciergeDesk.height}
                  alt={EDITORIAL_MEDIA.conciergeDesk.alt}
                  loading="lazy"
                  decoding="async"
                  className="aspect-4/3 w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#4A5A65] dark:text-[#A9B7C2]">
                Visual demonstration only: sample stages shown do not represent
                actual client records or a live database connection.
              </p>
            </Reveal>
          </div>

          {/* Right interactive illustrative tracker */}
          <Reveal delay={0.08} className="lg:col-span-7">
            <div className="glass-card rounded-2xl border p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-5">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#1F5E5B] dark:text-[#4CA9A3]">
                    Illustrative Sample Journey Preview
                  </p>
                  <p className="mt-1 font-serif text-2xl font-medium text-[#10222E] dark:text-[#F4EFE6]">
                    Delhi NCR Coordination Timeline
                  </p>
                </div>
                <Badge variant="neutral">Sample View Only</Badge>
              </div>

              {/* Selectable milestone list */}
              <div
                role="tablist"
                aria-label="Sample client journey milestones"
                className="mt-3 grid gap-2.5 sm:grid-cols-2"
              >
                {SAMPLE_JOURNEY_STAGES.map((stage, index) => {
                  const isSelected = stage.id === activeStage.id;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setSelectedStageId(stage.id)}
                      className={`flex cursor-pointer items-center justify-between rounded-xl border px-4 py-3 text-left transition-all ${
                        isSelected
                          ? 'border-[#10222E] bg-[#10222E] text-[#FAF7F2] shadow-sm dark:border-[#E7DEC9] dark:bg-[#E7DEC9] dark:text-[#0B151D]'
                          : 'border-[#E4DCCE]/90 bg-[#FAF7F2]/85 text-[#10222E] hover:border-[#B58E4C] dark:border-white/12 dark:bg-[#10202D]/85 dark:text-[#E7E0D4] dark:hover:border-[#D4B275]/60'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span
                          className={`text-xs font-semibold ${
                            isSelected
                              ? 'text-[#D4B275] dark:text-[#1F5E5B]'
                              : 'text-[#4A5A65] dark:text-[#A9B7C2]'
                          }`}
                        >
                          0{index + 1}
                        </span>
                        <span className="text-sm font-medium">
                          {stage.stageLabel}
                        </span>
                      </span>
                      <CheckCircle2
                        className={`h-4 w-4 shrink-0 ${
                          isSelected
                            ? 'text-[#D4B275] dark:text-[#1F5E5B]'
                            : 'text-[#1F5E5B]/65 dark:text-[#4CA9A3]/75'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>

              {/* Active Stage Detail Card */}
              <div
                role="tabpanel"
                aria-live="polite"
                className="card-elevated mt-6 rounded-xl p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#4A5A65] dark:text-[#A9B7C2]">
                    {activeStage.timestampLabel}
                  </span>
                  <Badge variant={STATUS_BADGE_MAP[activeStage.status]}>
                    {activeStage.status}
                  </Badge>
                </div>

                <h4 className="mt-3 font-serif text-2xl font-medium text-[#10222E] dark:text-[#F4EFE6]">
                  {activeStage.headline}
                </h4>
                <p className="mt-2 text-sm leading-relaxed text-[#4A5A65] dark:text-[#A9B7C2]">
                  {activeStage.detail}
                </p>

                <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-[#F3EDE3]/70 px-4 py-3 text-xs text-[#10222E] dark:bg-[#192C3B] dark:text-[#E7E0D4]">
                  {activeStage.status === 'Awaiting Review' ? (
                    <FileCheck2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#B58E4C] dark:text-[#D4B275]"
                      aria-hidden="true"
                    />
                  ) : (
                    <CalendarClock
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#1F5E5B] dark:text-[#4CA9A3]"
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    <strong className="font-semibold">Next Milestone: </strong>
                    {activeStage.nextStep}
                  </span>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>

      <SectionTransition
        variant="wave"
        fillClassName="fill-[#FDFBF7] dark:fill-[#0C1720]"
      />
    </section>
  );
}
