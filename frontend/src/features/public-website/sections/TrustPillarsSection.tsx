import { Compass, Plane, Stethoscope, UserCheck } from 'lucide-react';
import { Reveal, RevealGrid, RevealItem } from '@/components/common/MotionPrimitives';
import { SectionTransition } from '@/components/common/SectionDecor';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { TRUST_PILLARS } from '@/features/public-website/data/services';
import type { TrustPillar } from '@/types/landing';

const PILLAR_ICONS: Record<TrustPillar['iconName'], typeof Stethoscope> = {
  stethoscope: Stethoscope,
  compass: Compass,
  plane: Plane,
  userCheck: UserCheck,
};

export function TrustPillarsSection() {
  return (
    <section
      id="trust"
      aria-labelledby="trust-heading"
      className="bg-editorial-sage relative overflow-hidden pt-16 sm:pt-20"
    >
      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="Why Care & Back"
            title="More Than Travel. A Coordinated Care Journey."
            titleId="trust-heading"
            description="Planning medical or dental treatment abroad involves dozens of moving parts. We bring clinical logistics and travel coordination under one calm, accountable point of contact."
          />
        </Reveal>

        <RevealGrid className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST_PILLARS.map((pillar) => {
            const Icon = PILLAR_ICONS[pillar.iconName];
            return (
              <RevealItem key={pillar.id}>
                <article className="glass-card group flex h-full flex-col justify-between rounded-2xl border p-7 transition-all duration-300 hover:-translate-y-1 hover:border-[#B58E4C]/65 hover:shadow-lg dark:hover:border-[#D4B275]/45">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#1F5E5B]/20 bg-[#DCE7E4]/75 text-[#1F5E5B] transition-colors duration-200 group-hover:bg-[#1F5E5B] group-hover:text-[#FAF7F2] dark:border-[#4CA9A3]/30 dark:bg-[#1F5E5B]/25 dark:text-[#96DDD8] dark:group-hover:bg-[#4CA9A3] dark:group-hover:text-[#0B151D]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="font-serif text-2xl font-medium text-[#B58E4C] dark:text-[#D4B275]">
                        {pillar.number}
                      </span>
                    </div>

                    <h3 className="mt-7 font-serif text-2xl font-medium text-[#10222E] dark:text-[#F4EFE6]">
                      {pillar.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[#4A5A65] dark:text-[#A9B7C2]">
                      {pillar.description}
                    </p>
                  </div>
                </article>
              </RevealItem>
            );
          })}
        </RevealGrid>
      </div>

      <SectionTransition
        variant="arch"
        fillClassName="fill-[#F8F2E7] dark:fill-[#101E2A]"
      />
    </section>
  );
}
