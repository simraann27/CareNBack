import { useState } from 'react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { Reveal } from '@/components/common/MotionPrimitives';
import { SectionTransition } from '@/components/common/SectionDecor';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { FAQ_ITEMS } from '@/features/public-website/data/faq';
import { EDITORIAL_EASE } from '@/lib/motion';

export function FaqSection() {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id);
  const prefersReducedMotion = useReducedMotion();

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="bg-editorial-ivory relative overflow-hidden pt-16 sm:pt-20"
    >
      <div className="mx-auto max-w-4xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="Common Questions"
            title="Clarity Before You Travel"
            titleId="faq-heading"
            description="Straightforward answers about how Care & Back coordinates care, reviews provider listings, and keeps clinical decisions with licensed professionals."
            align="center"
          />
        </Reveal>

        <div className="mt-12 space-y-3">
          {FAQ_ITEMS.map((item) => {
            const isOpen = openId === item.id;
            const panelId = `faq-panel-${item.id}`;
            const buttonId = `faq-button-${item.id}`;

            return (
              <div
                key={item.id}
                className="card-elevated rounded-2xl px-6 transition-all duration-200 hover:border-[#B58E4C]/55 dark:hover:border-[#D4B275]/40"
              >
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleItem(item.id)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 py-5 text-left text-base font-medium text-[#10222E] transition-colors hover:text-[#1F5E5B] sm:text-lg dark:text-[#F4EFE6] dark:hover:text-[#4CA9A3]"
                  >
                    <span className="font-serif text-xl font-medium sm:text-2xl">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[#4A5A65] transition-transform duration-200 dark:text-[#A9B7C2] ${
                        isOpen
                          ? 'rotate-180 text-[#1F5E5B] dark:text-[#4CA9A3]'
                          : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </h3>

                <AnimatePresence initial={false}>
                  {isOpen ? (
                    <m.div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      initial={
                        prefersReducedMotion
                          ? { opacity: 1, height: 'auto' }
                          : { opacity: 0, height: 0 }
                      }
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, height: 0 }
                      }
                      transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
                      className="overflow-hidden"
                    >
                      <p className="pb-6 pr-8 text-sm leading-relaxed text-[#4A5A65] sm:text-base dark:text-[#A9B7C2]">
                        {item.answer}
                      </p>
                    </m.div>
                  ) : null}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>

      <SectionTransition
        variant="zigzag"
        fillClassName="fill-[#F1F6F3] dark:fill-[#0E1D25]"
      />
    </section>
  );
}
