import type { ReactNode } from 'react';

type PortalPageHeaderProps = {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
};

export function PortalPageHeader({
  eyebrow,
  title,
  description,
  action,
}: PortalPageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 border-b border-[#E4DCCE] pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-white/10">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#1F5E5B] dark:text-[#4CA9A3]">
          {eyebrow}
        </p>
        <h1 className="mt-2 font-serif text-3xl font-medium leading-tight text-[#10222E] sm:text-4xl dark:text-[#F4EFE6]">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4A5A65] sm:text-base dark:text-[#A9B7C2]">
          {description}
        </p>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
  );
}
