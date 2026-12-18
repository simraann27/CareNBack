import type { ReactNode } from 'react';
import { m } from 'motion/react';
import {
  EDITORIAL_EASE,
  fadeInUpVariants,
  staggerContainerVariants,
  viewportConfig,
} from '@/lib/motion';

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
};

export function Reveal({ children, className = '', delay = 0 }: RevealProps) {
  return (
    <m.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={viewportConfig}
      transition={{ duration: 0.58, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </m.div>
  );
}

type RevealGridProps = {
  children: ReactNode;
  className?: string;
};

export function RevealGrid({ children, className = '' }: RevealGridProps) {
  return (
    <m.div
      variants={staggerContainerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={viewportConfig}
      className={className}
    >
      {children}
    </m.div>
  );
}

export function RevealItem({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <m.div variants={fadeInUpVariants} className={className}>
      {children}
    </m.div>
  );
}
