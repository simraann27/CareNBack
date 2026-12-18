import { Compass, Plane, Stethoscope, UserCheck } from 'lucide-react';
import { Reveal, RevealGrid, RevealItem } from '@/components/common/MotionPrimitives';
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
      aria-labelledby="trust-heading"
      className="border-b border-[#E4DCCE] bg-[#FDFBF7] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="Why Care & Back"
            title="More Than Travel. A Coordinated Care Journey."
            description="Planning medical or dental treatment abroad involves dozens of moving parts. We bring clinical logistics and travel coordination under one calm, accountable point of contact."
          />
        </Reveal>

        <RevealGrid className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST_PILLARS.map((pillar) => {
            const Icon = PILLAR_ICONS[pillar.iconName];
            return (
              <RevealItem key={pillar.id}>
                <article className="glass-card group flex h-full flex-col justify-between rounded-md border p-7 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#B58E4C]/70 hover:shadow-md">
                  <div>
                    <div className="flex items-center justify-between border-b border-[#E4DCCE]/70 pb-4">
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-[#1F5E5B]/20 bg-[#DCE7E4]/75 text-[#1F5E5B] transition-colors duration-200 group-hover:bg-[#1F5E5B] group-hover:text-[#FAF7F2]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="font-serif text-2xl font-medium text-[#B58E4C]">
                        {pillar.number}
                      </span>
                    </div>

                    <h3
                      id={pillar.id === 'provider-coordination' ? 'trust-heading' : undefined}
                      className="mt-6 font-serif text-2xl font-medium text-[#10222E]"
                    >
                      {pillar.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[#4A5A65]">
                      {pillar.description}
                    </p>
                  </div>
                </article>
              </RevealItem>
            );
          })}
        </RevealGrid>
      </div>
    </section>
  );
}
