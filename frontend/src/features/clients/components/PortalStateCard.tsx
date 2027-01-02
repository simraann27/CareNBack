import type { ReactNode } from 'react';
import { AlertCircle, Loader2, type LucideIcon } from 'lucide-react';

type PortalEmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
};

export function PortalEmptyState({
  icon: Icon,
  title,
  description,
  action,
}: PortalEmptyStateProps) {
  return (
    <section className="rounded-2xl border border-[#E4DCCE] bg-[#FDFBF7] p-6 shadow-xs sm:p-8 dark:border-white/10 dark:bg-[#13222F]">
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-start">
        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#1F5E5B]/20 bg-[#DCE7E4]/75 text-[#1F5E5B] dark:border-[#4CA9A3]/30 dark:bg-[#1F5E5B]/25 dark:text-[#96DDD8]">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-serif text-2xl font-medium text-[#10222E] dark:text-[#F4EFE6]">
            {title}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4A5A65] dark:text-[#A9B7C2]">
            {description}
          </p>
          {action ? <div className="mt-5 flex flex-wrap gap-3">{action}</div> : null}
        </div>
      </div>
    </section>
  );
}

export function PortalLoadingState({ label }: { label: string }) {
  return (
    <div
      role="status"
      className="flex items-center gap-3 rounded-2xl border border-[#E4DCCE] bg-[#FDFBF7] px-5 py-6 text-sm text-[#4A5A65] dark:border-white/10 dark:bg-[#13222F] dark:text-[#A9B7C2]"
    >
      <Loader2
        className="h-4 w-4 animate-spin text-[#1F5E5B] dark:text-[#4CA9A3]"
        aria-hidden="true"
      />
      <span>{label}</span>
    </div>
  );
}

export function PortalErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-2xl border border-[#9E3B33]/35 bg-[#9E3B33]/10 p-5 text-sm text-[#7D2922] sm:flex-row sm:items-center sm:justify-between dark:border-red-400/35 dark:bg-red-950/40 dark:text-red-200"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{message}</span>
      </div>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="w-fit cursor-pointer rounded-xl border border-current px-3.5 py-1.5 text-xs font-semibold transition-opacity hover:opacity-80"
        >
          Try again
        </button>
      ) : null}
    </div>
  );
}
