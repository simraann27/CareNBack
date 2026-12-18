import type { ReactNode } from 'react';

type BadgeVariant = 'neutral' | 'teal' | 'champagne';

const BADGE_STYLES: Record<BadgeVariant, string> = {
  neutral:
    'border-[#E4DCCE]/90 bg-[#F3EDE3]/80 text-[#10222E] dark:border-white/12 dark:bg-[#172A39]/90 dark:text-[#E7E0D4]',
  teal:
    'border-[#1F5E5B]/20 bg-[#DCE7E4]/85 text-[#164644] dark:border-[#4CA9A3]/30 dark:bg-[#1F5E5B]/25 dark:text-[#96DDD8]',
  champagne:
    'border-[#B58E4C]/30 bg-[#F3EAD9]/85 text-[#5C441B] dark:border-[#D4B275]/30 dark:bg-[#B58E4C]/20 dark:text-[#E8CFA1]',
};

type BadgeProps = {
  variant?: BadgeVariant;
  className?: string;
  children: ReactNode;
};

export function Badge({
  variant = 'neutral',
  className = '',
  children,
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-medium tracking-wide ${BADGE_STYLES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
