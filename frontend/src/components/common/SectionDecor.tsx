import { m, useReducedMotion } from 'motion/react';
import { gentleFloatAnimate, gentleFloatTransition } from '@/lib/motion';

type CurveVariant = 'wave' | 'arch' | 'zigzag';

type SectionTransitionProps = {
  variant?: CurveVariant;
  fillClassName: string;
  flip?: boolean;
};

/**
 * Seamless SVG transition separating adjacent section tones without plain divider lines.
 */
export function SectionTransition({
  variant = 'wave',
  fillClassName,
  flip = false,
}: SectionTransitionProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none relative -mt-px w-full overflow-hidden leading-none ${
        flip ? 'rotate-180' : ''
      }`}
    >
      {variant === 'wave' ? (
        <svg
          viewBox="0 0 1440 56"
          preserveAspectRatio="none"
          className="block h-8 w-full sm:h-12"
        >
          <path
            d="M0,24 C320,56 640,0 960,26 C1180,44 1320,34 1440,18 L1440,56 L0,56 Z"
            className={fillClassName}
          />
          <path
            d="M0,24 C320,56 640,0 960,26 C1180,44 1320,34 1440,18"
            fill="none"
            className="stroke-[#1F5E5B]/15 dark:stroke-[#4CA9A3]/20"
            strokeWidth="1.25"
          />
        </svg>
      ) : variant === 'arch' ? (
        <svg
          viewBox="0 0 1440 48"
          preserveAspectRatio="none"
          className="block h-7 w-full sm:h-11"
        >
          <path
            d="M0,40 Q720,-8 1440,40 L1440,48 L0,48 Z"
            className={fillClassName}
          />
          <path
            d="M0,40 Q720,-8 1440,40"
            fill="none"
            className="stroke-[#B58E4C]/22 dark:stroke-[#D4B275]/20"
            strokeWidth="1.25"
          />
        </svg>
      ) : (
        <svg
          viewBox="0 0 1440 32"
          preserveAspectRatio="none"
          className="block h-5 w-full sm:h-7"
        >
          <path
            d="M0,18 L120,6 L240,18 L360,6 L480,18 L600,6 L720,18 L840,6 L960,18 L1080,6 L1200,18 L1320,6 L1440,18 L1440,32 L0,32 Z"
            className={fillClassName}
          />
          <path
            d="M0,18 L120,6 L240,18 L360,6 L480,18 L600,6 L720,18 L840,6 L960,18 L1080,6 L1200,18 L1320,6 L1440,18"
            fill="none"
            className="stroke-[#1F5E5B]/14 dark:stroke-[#4CA9A3]/18"
            strokeWidth="1"
          />
        </svg>
      )}
    </div>
  );
}

/**
 * Minimal understated dot matrix accent for editorial depth.
 */
export function SubtleDotPattern({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`dot-pattern-accent pointer-events-none select-none ${className}`}
    />
  );
}

/**
 * Gentle floating abstract contour ring behind selected focal compositions.
 */
export function FloatingContourAccent({
  className = '',
}: {
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <m.div
      aria-hidden="true"
      animate={prefersReducedMotion ? undefined : gentleFloatAnimate}
      transition={prefersReducedMotion ? undefined : gentleFloatTransition}
      className={`pointer-events-none absolute -z-10 select-none ${className}`}
    >
      <svg
        width="260"
        height="260"
        viewBox="0 0 260 260"
        fill="none"
        className="opacity-65 dark:opacity-45"
      >
        <circle
          cx="130"
          cy="130"
          r="112"
          className="stroke-[#1F5E5B]/16 dark:stroke-[#4CA9A3]/22"
          strokeWidth="1"
          strokeDasharray="4 6"
        />
        <circle
          cx="130"
          cy="130"
          r="82"
          className="stroke-[#B58E4C]/20 dark:stroke-[#D4B275]/22"
          strokeWidth="1"
        />
      </svg>
    </m.div>
  );
}
