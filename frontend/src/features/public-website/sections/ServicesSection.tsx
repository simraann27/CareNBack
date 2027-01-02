import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Building2,
  Car,
  Check,
  ClipboardCheck,
  HandHeart,
  HeartPulse,
  Luggage,
} from 'lucide-react';
import { Reveal } from '@/components/common/MotionPrimitives';
import {
  SectionTransition,
  SubtleDotPattern,
} from '@/components/common/SectionDecor';
import { Button } from '@/components/ui/Button';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SERVICE_CATEGORIES } from '@/features/public-website/data/services';
import { EDITORIAL_EASE } from '@/lib/motion';
import type { ServiceCategory, ServiceCategoryId } from '@/types/landing';

const CATEGORY_ICONS: Record<ServiceCategory['iconName'], typeof HeartPulse> = {
  heartPulse: HeartPulse,
  luggage: Luggage,
  car: Car,
  building2: Building2,
  handHeart: HandHeart,
  clipboardCheck: ClipboardCheck,
};

type ServicesSectionProps = {
  onSelectServiceCategory: (categoryTitle: string) => void;
};

export function ServicesSection({
  onSelectServiceCategory,
}: ServicesSectionProps) {
  const [activeFilter, setActiveFilter] = useState<'all' | ServiceCategoryId>('all');
  const prefersReducedMotion = useReducedMotion();

  const visibleCategories =
    activeFilter === 'all'
      ? SERVICE_CATEGORIES
      : SERVICE_CATEGORIES.filter((cat) => cat.id === activeFilter);

  return (
    <section
      id="services"
      aria-labelledby="services-heading"
      className="bg-editorial-cream relative overflow-hidden pt-16 sm:pt-20"
    >
      <SubtleDotPattern className="pointer-events-none absolute right-10 top-12 hidden h-36 w-36 rounded-2xl opacity-45 lg:block" />
      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8">
        {/* Static Header, Description, and Coordination Notice — never replaced when filtering */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <Reveal>
            <SectionHeading
              eyebrow="Coordination Scope"
              title="Support at Every Step of Your Journey"
              titleId="services-heading"
              description="Select a complete concierge package or request individual coordination services across medical scheduling, travel preparation, transfers, accommodation, and recovery support."
            />
            <Link to="/directory" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-teal px-5 text-sm font-semibold text-white hover:bg-teal-dark">
              Find a service provider <ArrowRight size={17} aria-hidden />
            </Link>
          </Reveal>
          <p className="glass-card max-w-sm rounded-2xl border px-5 py-4 text-xs leading-relaxed text-[#4A5A65] dark:text-[#A9B7C2]">
            <strong className="font-semibold text-[#10222E] dark:text-[#F4EFE6]">
              Coordination Notice:
            </strong>{' '}
            Care &amp; Back coordinates non-clinical logistics and provider
            connections; we do not provide licensed medical advice or clinical
            treatment.
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter service categories"
          className="mt-10 flex flex-wrap gap-2.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeFilter === 'all'}
            onClick={() => setActiveFilter('all')}
            className={`cursor-pointer rounded-full border px-4 py-2 text-xs font-medium tracking-wide transition-all duration-200 ${
              activeFilter === 'all'
                ? 'border-[#10222E] bg-[#10222E] text-[#FAF7F2] shadow-xs dark:border-[#E7DEC9] dark:bg-[#E7DEC9] dark:text-[#0B151D]'
                : 'border-[#D8CEBC]/80 bg-[#FDFBF7]/85 text-[#4A5A65] hover:border-[#10222E] hover:text-[#10222E] dark:border-white/15 dark:bg-[#13222F]/85 dark:text-[#A9B7C2] dark:hover:border-[#D4B275] dark:hover:text-[#F4EFE6]'
            }`}
          >
            All Categories ({SERVICE_CATEGORIES.length})
          </button>
          {SERVICE_CATEGORIES.map((category) => {
            const isSelected = activeFilter === category.id;
            return (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveFilter(category.id)}
                className={`cursor-pointer rounded-full border px-4 py-2 text-xs font-medium tracking-wide transition-all duration-200 ${
                  isSelected
                    ? 'border-[#10222E] bg-[#10222E] text-[#FAF7F2] shadow-xs dark:border-[#E7DEC9] dark:bg-[#E7DEC9] dark:text-[#0B151D]'
                    : 'border-[#D8CEBC]/80 bg-[#FDFBF7]/85 text-[#4A5A65] hover:border-[#10222E] hover:text-[#10222E] dark:border-white/15 dark:bg-[#13222F]/85 dark:text-[#A9B7C2] dark:hover:border-[#D4B275] dark:hover:text-[#F4EFE6]'
                }`}
              >
                {category.code}. {category.title}
              </button>
            );
          })}
        </div>

        {/* Filtered Category Cards Grid (explicit animate on filter switch so cards never stay hidden) */}
        <AnimatePresence mode="wait">
          <m.div
            key={activeFilter}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
            className="mt-9 grid gap-6 md:grid-cols-2 lg:grid-cols-3"
          >
            {visibleCategories.map((category, index) => {
              const Icon = CATEGORY_ICONS[category.iconName];
              return (
                <m.article
                  key={category.id}
                  initial={
                    prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.3,
                    delay: prefersReducedMotion ? 0 : index * 0.04,
                    ease: EDITORIAL_EASE,
                  }}
                  className="card-elevated group flex h-full flex-col justify-between rounded-2xl p-7 transition-all duration-300 hover:-translate-y-1 hover:border-[#B58E4C]/70 hover:shadow-lg dark:hover:border-[#D4B275]/45"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#F3EDE3] text-[#1F5E5B] transition-colors duration-200 group-hover:bg-[#1F5E5B] group-hover:text-[#FAF7F2] dark:bg-[#1B3142] dark:text-[#96DDD8] dark:group-hover:bg-[#4CA9A3] dark:group-hover:text-[#0B151D]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B58E4C] dark:text-[#D4B275]">
                        Category {category.code}
                      </span>
                    </div>

                    <h3 className="mt-6 font-serif text-2xl font-medium text-[#10222E] dark:text-[#F4EFE6]">
                      {category.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#4A5A65] dark:text-[#A9B7C2]">
                      {category.summary}
                    </p>

                    <ul className="mt-5 space-y-2.5 pt-2">
                      {category.items.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-sm text-[#10222E]/90 dark:text-[#E7E0D4]"
                        >
                          <Check
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#1F5E5B] dark:text-[#4CA9A3]"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-7 pt-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full justify-between"
                      onClick={() => onSelectServiceCategory(category.title)}
                    >
                      <span>
                        Inquire About{' '}
                        {category.code === 'A'
                          ? 'Medical Coordination'
                          : category.title}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </m.article>
              );
            })}
          </m.div>
        </AnimatePresence>
      </div>

      <SectionTransition
        variant="zigzag"
        fillClassName="fill-[#FDFBF7] dark:fill-[#0C1720]"
      />
    </section>
  );
}
