import { useState } from 'react';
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
import { Reveal, RevealGrid, RevealItem } from '@/components/common/MotionPrimitives';
import { Button } from '@/components/ui/Button';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SERVICE_CATEGORIES } from '@/features/public-website/data/services';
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

  const visibleCategories =
    activeFilter === 'all'
      ? SERVICE_CATEGORIES
      : SERVICE_CATEGORIES.filter((cat) => cat.id === activeFilter);

  return (
    <section
      id="services"
      aria-labelledby="services-heading"
      className="border-b border-[#E4DCCE] bg-[#FAF7F2] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <Reveal>
            <SectionHeading
              eyebrow="Coordination Scope"
              title="Support at Every Step of Your Journey"
              description="Select a complete concierge package or request individual coordination services across medical scheduling, travel preparation, transfers, accommodation, and recovery support."
            />
          </Reveal>
          <p className="max-w-sm rounded-sm border border-[#E4DCCE] bg-[#F3EDE3]/70 px-4 py-3 text-xs leading-relaxed text-[#4A5A65]">
            <strong className="font-semibold text-[#10222E]">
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
          className="mt-10 flex flex-wrap gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeFilter === 'all'}
            onClick={() => setActiveFilter('all')}
            className={`cursor-pointer rounded-sm border px-3.5 py-2 text-xs font-medium tracking-wide transition-colors ${
              activeFilter === 'all'
                ? 'border-[#10222E] bg-[#10222E] text-[#FAF7F2]'
                : 'border-[#E4DCCE] bg-[#FDFBF7] text-[#4A5A65] hover:border-[#10222E] hover:text-[#10222E]'
            }`}
          >
            All Categories ({SERVICE_CATEGORIES.length})
          </button>
          {SERVICE_CATEGORIES.map((category) => (
            <button
              key={category.id}
              type="button"
              role="tab"
              aria-selected={activeFilter === category.id}
              onClick={() => setActiveFilter(category.id)}
              className={`cursor-pointer rounded-sm border px-3.5 py-2 text-xs font-medium tracking-wide transition-colors ${
                activeFilter === category.id
                  ? 'border-[#10222E] bg-[#10222E] text-[#FAF7F2]'
                  : 'border-[#E4DCCE] bg-[#FDFBF7] text-[#4A5A65] hover:border-[#10222E] hover:text-[#10222E]'
              }`}
            >
              {category.code}. {category.title}
            </button>
          ))}
        </div>

        {/* Category Cards Grid */}
        <RevealGrid className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visibleCategories.map((category) => {
            const Icon = CATEGORY_ICONS[category.iconName];
            return (
              <RevealItem key={category.id}>
                <article className="group flex h-full flex-col justify-between rounded-md border border-[#E4DCCE] bg-[#FDFBF7] p-7 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#B58E4C]/75 hover:shadow-md">
                  <div>
                    <div className="flex items-center justify-between border-b border-[#E4DCCE] pb-4">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-[#F3EDE3] text-[#1F5E5B] transition-colors duration-200 group-hover:bg-[#1F5E5B] group-hover:text-[#FAF7F2]">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B58E4C]">
                          Category {category.code}
                        </span>
                      </div>
                    </div>

                    <h3
                      id={category.id === 'medical' ? 'services-heading' : undefined}
                      className="mt-5 font-serif text-2xl font-medium text-[#10222E]"
                    >
                      {category.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#4A5A65]">
                      {category.summary}
                    </p>

                    <ul className="mt-5 space-y-2.5 border-t border-[#E4DCCE]/70 pt-4">
                      {category.items.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-sm text-[#10222E]/90"
                        >
                          <Check
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#1F5E5B]"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 pt-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full justify-between"
                      onClick={() => onSelectServiceCategory(category.title)}
                    >
                      <span>Inquire About {category.code === 'A' ? 'Medical Coordination' : category.title}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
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
