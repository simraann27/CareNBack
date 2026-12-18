import { useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { Reveal } from '@/components/common/MotionPrimitives';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { FAQ_ITEMS } from '@/features/public-website/data/faq';
import { EDITORIAL_EASE } from '@/lib/motion';

export function FaqSection() {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id);

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="border-b border-[#E4DCCE] bg-[#FAF7F2] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="Common Questions"
            title="Clarity Before You Travel"
            description="Straightforward answers about how Care & Back coordinates care, reviews provider listings, and keeps clinical decisions with licensed professionals."
            align="center"
          />
          <h3 id="faq-heading" className="sr-only">
            Frequently Asked Questions
          </h3>
        </Reveal>

        <div className="mt-12 divide-y divide-[#E4DCCE] rounded-sm border border-[#E4DCCE] bg-[#FDFBF7]">
          {FAQ_ITEMS.map((item) => {
            const isOpen = openId === item.id;
            const panelId = `faq-panel-${item.id}`;
            const buttonId = `faq-button-${item.id}`;

            return (
              <div key={item.id} className="px-6 py-1">
                <h4>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleItem(item.id)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 py-5 text-left text-base font-medium text-[#10222E] transition-colors hover:text-[#1F5E5B] sm:text-lg"
                  >
                    <span className="font-serif text-xl font-medium sm:text-2xl">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[#4A5A65] transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#1F5E5B]' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </h4>

                <AnimatePresence initial={false}>
                  {isOpen ? (
                    <m.div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
                      className="overflow-hidden"
                    >
                      <p className="pb-6 pr-8 text-sm leading-relaxed text-[#4A5A65] sm:text-base">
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
    </section>
  );
}
