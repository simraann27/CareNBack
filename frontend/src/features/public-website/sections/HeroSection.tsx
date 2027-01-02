import { m } from 'motion/react';
import { ArrowRight, Compass, MapPin, ShieldCheck } from 'lucide-react';
import {
  FloatingContourAccent,
  SectionTransition,
  SubtleDotPattern,
} from '@/components/common/SectionDecor';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EDITORIAL_MEDIA } from '@/features/public-website/data/media';
import { EDITORIAL_EASE } from '@/lib/motion';

const HERO_SNAPSHOT_ITEMS = [
  {
    icon: ShieldCheck,
    title: 'HOSPITAL CONTACTS',
    description: 'Direct links to official hospital websites.',
  },
  {
    icon: Compass,
    title: 'TAILORED PLANS',
    description: 'Itemized quotes shared before payment.',
  },
  {
    icon: MapPin,
    title: 'ON-GROUND SUPPORT',
    description: 'Transfers, stays and return coordination.',
  },
] as const;

export function HeroSection() {
  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="top"
      aria-labelledby="hero-heading"
      className="bg-editorial-hero relative overflow-hidden pt-10 sm:pt-14 lg:pt-18"
    >
      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8 lg:pb-24">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Editorial Copy Column */}
          <div className="lg:col-span-6">
            <m.div
              initial={{ opacity: 0.9, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, ease: EDITORIAL_EASE }}
              className="flex flex-wrap items-center gap-3"
            >
              <Badge variant="champagne">
                Medical Travel Concierge · Delhi NCR, India
              </Badge>
            </m.div>

            {/* Keep H1 visible immediately for optimal LCP */}
            <m.h1
              id="hero-heading"
              initial={{ y: 12 }}
              animate={{ y: 0 }}
              transition={{ duration: 0.5, ease: EDITORIAL_EASE }}
              className="mt-6 font-serif text-[2.45rem] font-medium leading-[1.06] text-[#10222E] sm:text-5xl lg:text-[3.65rem] dark:text-[#F4EFE6]"
            >
              Your Healthcare Journey in India, With the Right Support.
            </m.h1>

            <m.p
              initial={{ opacity: 0.9, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: EDITORIAL_EASE }}
              className="mt-6 max-w-xl text-base leading-[1.7] text-[#4A5A65] sm:text-[1.075rem] dark:text-[#A9B7C2]"
            >
              From exploring doctor and hospital options to coordinating your stay
              and travel, Care &amp; Back helps make your medical journey to Delhi
              NCR more organized and supported.
            </m.p>

            {/* Staggered CTAs */}
            <m.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16, ease: EDITORIAL_EASE }}
              className="mt-9 flex flex-col gap-3.5 sm:flex-row sm:items-center sm:gap-4"
            >
              <Button
                variant="primary"
                size="lg"
                href="#contact"
                onClick={() => scrollTo('contact')}
                className="group"
              >
                <span>Plan Your Medical Journey</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Button>
              <Button
                variant="secondary"
                size="lg"
                href="#services"
                onClick={() => scrollTo('services')}
              >
                Explore Our Services
              </Button>
            </m.div>

            {/* Open editorial summary strip (no rigid divider box) */}
            <m.dl
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.24, ease: EDITORIAL_EASE }}
              className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-3"
            >
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#1F5E5B] dark:text-[#4CA9A3]">
                  Who We Help
                </dt>
                <dd className="mt-1.5 text-sm font-medium text-[#10222E] dark:text-[#F4EFE6]">
                  US-based patients &amp; families
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#1F5E5B] dark:text-[#4CA9A3]">
                  Concierge coverage
                </dt>
                <dd className="mt-1.5 text-sm font-medium text-[#10222E] dark:text-[#F4EFE6]">
                  Delhi NCR, India
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#1F5E5B] dark:text-[#4CA9A3]">
                  Our Role
                </dt>
                <dd className="mt-1.5 text-sm font-medium text-[#10222E] dark:text-[#F4EFE6]">
                  Care &amp; travel coordination
                </dd>
              </div>
            </m.dl>
          </div>

          {/* Authentic Healthcare Photography + Floating Glassmorphic Panel */}
          <div className="relative z-10 lg:col-span-6">
            <SubtleDotPattern className="absolute -right-6 -top-6 -z-10 hidden h-32 w-32 rounded-2xl opacity-70 sm:block" />
            <FloatingContourAccent className="-bottom-10 -left-12 hidden lg:block" />
            <m.div
              initial={{ opacity: 0.85, scale: 1.02 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, ease: EDITORIAL_EASE }}
              className="relative overflow-hidden rounded-2xl border border-[#E4DCCE]/80 bg-[#F3EDE3] shadow-[0_24px_48px_-20px_rgba(16,34,46,0.22)] dark:border-white/15 dark:bg-[#13222F] dark:shadow-[0_24px_48px_-20px_rgba(0,0,0,0.65)]"
            >
              <img
                src={EDITORIAL_MEDIA.heroConsultation.src}
                srcSet={EDITORIAL_MEDIA.heroConsultation.srcSet}
                sizes="(max-width: 1024px) 100vw, 50vw"
                width={EDITORIAL_MEDIA.heroConsultation.width}
                height={EDITORIAL_MEDIA.heroConsultation.height}
                alt={EDITORIAL_MEDIA.heroConsultation.alt}
                fetchPriority="high"
                decoding="async"
                className="aspect-3/2 w-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-linear-to-t from-[#10222E]/30 via-transparent to-transparent"
              />
            </m.div>

            {/* Floating glassmorphic information panel */}
            <m.aside
              aria-label="Concierge service pillars"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2, ease: EDITORIAL_EASE }}
              className="glass-surface mt-4 rounded-2xl border p-5 sm:relative sm:z-10 sm:mx-5 sm:-mt-14 sm:p-6"
            >
              <div className="grid gap-5 sm:grid-cols-3 sm:gap-4">
                {HERO_SNAPSHOT_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} className="flex items-start gap-3">
                      <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#1F5E5B]/20 bg-[#DCE7E4]/80 text-[#1F5E5B] dark:border-[#4CA9A3]/30 dark:bg-[#1F5E5B]/25 dark:text-[#96DDD8]">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#10222E] dark:text-[#F4EFE6]">
                          {item.title}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#4A5A65] dark:text-[#A9B7C2]">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </m.aside>
          </div>
        </div>
      </div>

      <SectionTransition
        variant="wave"
        fillClassName="fill-[#F1F6F3] dark:fill-[#0E1D25]"
      />
    </section>
  );
}
