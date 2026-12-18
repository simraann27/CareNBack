import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { EDITORIAL_EASE } from '@/lib/motion';

const SECTION_IDS = [
  'top',
  'trust',
  'services',
  'how-it-works',
  'plans',
  'journey-preview',
  'faq',
  'contact',
] as const;

export function ScrollControl() {
  const [atBottom, setAtBottom] = useState(false);
  const [visible, setVisible] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const updateScrollState = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight;
      const viewportHeight = window.innerHeight;

      setVisible(scrollTop > 120 || docHeight > viewportHeight * 1.4);

      const contactEl = document.getElementById('contact');
      const nearContactBottom =
        contactEl !== null &&
        contactEl.getBoundingClientRect().top <= viewportHeight * 0.45;
      const nearPageBottom = scrollTop + viewportHeight >= docHeight - 260;

      setAtBottom(nearContactBottom || nearPageBottom);
    };

    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
    };
  }, []);

  const handleClick = () => {
    const behavior: ScrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';

    if (atBottom) {
      window.scrollTo({ top: 0, behavior });
      return;
    }

    const headerOffset = 88;
    const elements = SECTION_IDS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => el !== null,
    );

    const nextSection = elements.find((el) => {
      const top = el.getBoundingClientRect().top;
      return top > headerOffset + 24;
    });

    if (nextSection) {
      const targetY =
        window.scrollY + nextSection.getBoundingClientRect().top - headerOffset;
      window.scrollTo({ top: Math.max(0, targetY), behavior });
    } else {
      window.scrollTo({ top: 0, behavior });
    }
  };

  return (
    <AnimatePresence>
      {visible ? (
        <m.button
          type="button"
          onClick={handleClick}
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
          whileHover={prefersReducedMotion ? undefined : { scale: 1.06 }}
          whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
          transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
          aria-label={atBottom ? 'Scroll back to top' : 'Scroll to next section'}
          title={atBottom ? 'Back to top' : 'Next section'}
          className="glass-surface fixed bottom-6 right-6 z-40 inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border text-[#10222E] shadow-lg transition-colors hover:border-[#1F5E5B] hover:text-[#1F5E5B] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#1F5E5B] dark:text-[#F4EFE6] dark:hover:border-[#4CA9A3] dark:hover:text-[#4CA9A3]"
        >
          {atBottom ? (
            <ArrowUp className="h-5 w-5" aria-hidden="true" />
          ) : (
            <ArrowDown className="h-5 w-5" aria-hidden="true" />
          )}
        </m.button>
      ) : null}
    </AnimatePresence>
  );
}
