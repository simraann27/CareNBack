import type { TargetAndTransition, Transition, Variants } from 'motion/react';

export const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const editorialTransition: Transition = {
  duration: 0.6,
  ease: EDITORIAL_EASE,
};

export const viewportConfig = {
  once: true,
  amount: 0.14,
} as const;

export const fadeInUpVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 18,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: editorialTransition,
  },
};

export const staggerContainerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.04,
    },
  },
};

export const subtleCardHover = {
  y: -4,
  transition: { duration: 0.25, ease: EDITORIAL_EASE },
} as const;

export const gentleFloatAnimate: TargetAndTransition = {
  y: [0, -6, 0],
};

export const gentleFloatTransition: Transition = {
  duration: 6.5,
  repeat: Infinity,
  ease: 'easeInOut',
};
