import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';

type SummaryMetricItem = {
  label: string;
  value: string;
  note: string;
  to: string;
};

type OverviewMetricsStripProps = {
  activeCases?: number;
  upcoming?: number;
  invoices?: number | null;
  uploadedDocumentsCount: number | null;
  loading: boolean;
};

export function OverviewMetricsStrip({
  activeCases, upcoming, invoices,
  uploadedDocumentsCount,
  loading,
}: OverviewMetricsStripProps) {
  const items: SummaryMetricItem[] = [
    {
      label: 'Active cases',
      value: String(activeCases ?? '—'),
      note: 'View requests and milestones',
      to: '/portal/client/journey',
    },
    {
      label: 'Upcoming appointments',
      value: String(upcoming ?? '—'),
      note: 'Confirmed bookings',
      to: '/portal/client/bookings',
    },
    {
      label: 'Uploaded documents',
      value: loading
        ? '—'
        : uploadedDocumentsCount !== null
          ? String(uploadedDocumentsCount)
          : '—',
      note:
        loading
          ? 'Checking files'
          : uploadedDocumentsCount === 1
            ? '1 file on file'
            : uploadedDocumentsCount && uploadedDocumentsCount > 1
              ? `${uploadedDocumentsCount} files on file`
              : 'No files uploaded yet',
      to: '/portal/client/documents',
    },
    {
      label: 'Open invoices',
      value: String(invoices ?? '—'),
      note: 'View quotes and invoices',
      to: '/portal/client/payments',
    },
  ];

  return (
    <section aria-labelledby="summary-metrics-heading">
      <h2 id="summary-metrics-heading" className="sr-only">
        Account Summary
      </h2>
      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-[#E5DDD0] bg-[#E5DDD0] sm:grid-cols-2 lg:grid-cols-4 dark:border-white/10 dark:bg-white/10">
        {items.map((item) => (
          <Link
            key={item.label}
            to={item.to}
            className="group flex flex-col justify-between bg-[#FDFBF7] p-5 transition-colors hover:bg-[#F7F2E9] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#B35C43] dark:bg-[#13222F] dark:hover:bg-[#182B3A]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#697277] dark:text-[#A9B7C2]">
                {item.label}
              </span>
              <ArrowUpRight
                className="h-3.5 w-3.5 text-[#9AA2A7] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#B35C43] dark:group-hover:text-[#DC8A72]"
                aria-hidden="true"
              />
            </div>

            <div className="mt-4">
              <p className="font-serif text-3xl font-medium tabular-nums text-[#1E2528] dark:text-[#F4EFE6]">
                {item.value}
              </p>
              <p className="mt-1 text-xs text-[#697277] dark:text-[#A9B7C2]">
                {item.note}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
