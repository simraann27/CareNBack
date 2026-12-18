import type { ReactNode } from 'react';

type BadgeVariant = 'neutral' | 'teal' | 'champagne';

const BADGE_STYLES: Record<BadgeVariant, string> = {
  neutral: 'border-[#E4DCCE] bg-[#F3EDE3] text-[#10222E]',
  teal: 'border-[#1F5E5B]/25 bg-[#DCE7E4] text-[#164644]',
  champagne: 'border-[#B58E4C]/35 bg-[#F3EAD9] text-[#5C441B]',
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
      className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-xs font-medium tracking-wide ${BADGE_STYLES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
