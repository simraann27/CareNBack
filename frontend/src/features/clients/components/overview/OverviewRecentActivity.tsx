import { Clock, FileText, UserCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ALL_DOCUMENT_CATEGORIES } from '@/features/clients/types';
import type {
  ClientDetailsRecord,
  ClientProfileRecord,
  OverviewDocumentSummary,
} from '@/features/clients/types';

type ActivityEntry = {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  kind: 'document' | 'profile';
};

type OverviewRecentActivityProps = {
  profile: ClientProfileRecord | null;
  clientDetails: ClientDetailsRecord | null;
  recentDocuments: OverviewDocumentSummary[];
  loading: boolean;
};

function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function getCategoryLabel(slug: string): string {
  return (
    ALL_DOCUMENT_CATEGORIES.find((cat) => cat.slug === slug)?.label ??
    'Client document'
  );
}

export function OverviewRecentActivity({
  profile,
  clientDetails,
  recentDocuments,
  loading,
}: OverviewRecentActivityProps) {
  const entries: ActivityEntry[] = [];

  for (const doc of recentDocuments) {
    entries.push({
      id: `doc-${doc.id}`,
      title: `Uploaded ${doc.file_name}`,
      detail: getCategoryLabel(doc.category_slug),
      timestamp: doc.created_at,
      kind: 'document',
    });
  }

  if (clientDetails?.updated_at) {
    entries.push({
      id: `details-${clientDetails.updated_at}`,
      title: 'Updated patient & travel preferences',
      detail:
        clientDetails.care_recipient === 'family_member'
          ? 'Care recipient: Family member'
          : clientDetails.care_recipient === 'self'
            ? 'Care recipient: Self'
            : 'Saved client preference record',
      timestamp: clientDetails.updated_at,
      kind: 'profile',
    });
  } else if (profile?.updated_at && profile.updated_at !== profile.created_at) {
    entries.push({
      id: `profile-${profile.updated_at}`,
      title: 'Updated personal contact details',
      detail: 'Account profile saved',
      timestamp: profile.updated_at,
      kind: 'profile',
    });
  }

  entries.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );

  const visibleEntries = entries.slice(0, 5);

  return (
    <section
      aria-labelledby="recent-activity-heading"
      className="flex flex-col justify-between rounded-lg border border-[#E5DDD0] bg-[#FDFBF7] p-6 sm:p-7 dark:border-white/10 dark:bg-[#13222F]"
    >
      <div>
        <div className="flex items-center justify-between gap-3 border-b border-[#EDE6DA] pb-4 dark:border-white/10">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B35C43] dark:text-[#DC8A72]">
              Recent Activity
            </p>
            <h2
              id="recent-activity-heading"
              className="mt-1.5 font-serif text-2xl font-medium text-[#1E2528] dark:text-[#F4EFE6]"
            >
              Recorded updates
            </h2>
          </div>
          <Link
            to="/portal/client/documents"
            className="text-xs font-medium text-[#5B6469] underline-offset-4 hover:text-[#B35C43] hover:underline dark:text-[#A9B7C2] dark:hover:text-[#DC8A72]"
          >
            Documents
          </Link>
        </div>

        {loading ? (
          <p className="mt-5 text-sm text-[#5B6469] dark:text-[#A9B7C2]">
            Loading recent records…
          </p>
        ) : visibleEntries.length === 0 ? (
          <div className="mt-5 rounded-md border border-dashed border-[#DFD5C5] bg-[#FAF7F2]/70 px-5 py-7 text-center dark:border-white/15 dark:bg-white/[0.03]">
            <Clock
              className="mx-auto h-5 w-5 text-[#9AA2A7] dark:text-[#8E9CA5]"
              aria-hidden="true"
            />
            <p className="mt-2.5 text-sm font-medium text-[#1E2528] dark:text-[#F4EFE6]">
              No activity recorded yet
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#5B6469] dark:text-[#A9B7C2]">
              Profile updates, document uploads, and future request status
              changes will appear here with timestamps.
            </p>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-[#EDE6DA] dark:divide-white/10">
            {visibleEntries.map((entry) => {
              const Icon = entry.kind === 'document' ? FileText : UserCheck;
              return (
                <li
                  key={entry.id}
                  className="flex items-start justify-between gap-3 py-3.5 first:pt-1 last:pb-0"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#E5DDD0] bg-[#FAF7F2] text-[#B35C43] dark:border-white/12 dark:bg-white/5 dark:text-[#DC8A72]"
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#1E2528] dark:text-[#F4EFE6]">
                        {entry.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#5B6469] dark:text-[#A9B7C2]">
                        {entry.detail}
                      </p>
                    </div>
                  </div>
                  <time
                    dateTime={entry.timestamp}
                    className="shrink-0 pt-0.5 text-[11px] tabular-nums text-[#697277] dark:text-[#A9B7C2]"
                  >
                    {formatTimestamp(entry.timestamp)}
                  </time>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <p className="mt-6 border-t border-[#EDE6DA] pt-3.5 text-xs text-[#697277] dark:border-white/10 dark:text-[#A9B7C2]">
        Request-specific coordinator updates will appear here once a care
        request is opened for your account.
      </p>
    </section>
  );
}
