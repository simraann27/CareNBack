import { VendorDetails } from '@/components/VendorDetails';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { RefreshCw } from 'lucide-react';
import { DataTable, type DataColumn } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import {
  DANGER_BTN_CLASS,
  FIELD_INPUT_CLASS,
  FIELD_LABEL_CLASS,
  PRIMARY_BTN_CLASS,
  SchemaNotice,
  SECONDARY_BTN_CLASS,
} from '@/components/ui/SchemaNotice';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/ToastProvider';
import { formatDate, formatDateTime } from '@/lib/format';
import {
  reviewProviderDocument,
  openCredential,
  fetchProviderDetail,
  listProviders,
  processProviderApplication,
  type ProviderEnriched,
} from '@/services/providersService';
import type {
  ProviderApprovalStatus,
  ProviderDocumentRow,
  ProviderNotificationRow,
  ProviderReviewHistoryRow,
} from '@/types/database';

export function ProviderApplicationsPage() {
  const requestId = useRef(0);
  const toast = useToast();
  const { session } = useAuth();
  const [providers, setProviders] = useState<ProviderEnriched[]>([]);
  const [hasExtendedCols, setHasExtendedCols] = useState(true);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'pending' | 'corrections' | ProviderApprovalStatus | 'all'>(
    'pending',
  );

  const [selected, setSelected] = useState<ProviderEnriched | null>(null);
  const [documents, setDocuments] = useState<ProviderDocumentRow[]>([]);
  const [history, setHistory] = useState<ProviderReviewHistoryRow[]>([]);
  const [notifications, setNotifications] = useState<ProviderNotificationRow[]>([]);

  const [notes, setNotes] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await listProviders();
    setProviders(res.providers);
    setHasExtendedCols(res.hasExtendedCols);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function openApp(p: ProviderEnriched) {
    const request = ++requestId.current;
    setDocuments([]);
    setHistory([]);
    setNotifications([]);
    setSelected(p);
    setNotes('');
    setExpiryDate(p.verification_expires_at ?? '');
    const d = await fetchProviderDetail(p.id);
    if (request !== requestId.current) return;
    setDocuments(d.documents);
    setHistory(d.history);
    setNotifications(d.notifications);
  }

  async function runAction(action: 'approve' | 'reject' | 'request_corrections') {
    if (!selected) return;
    if (action === 'request_corrections' && !notes.trim()) {
      toast.error('Please enter correction notes before sending back.');
      return;
    }
    setBusy(true);
    try {
      await processProviderApplication({
        providerProfileId: selected.id,
        action,
        notes,
        verificationExpiresAt: action === 'approve' ? expiryDate || null : null,
        notifyApplicant: true,
      });
      toast.success(
        action === 'approve'
          ? 'Application approved. The vendor can now open their provider workspace.'
          : action === 'reject'
            ? 'Application rejected & logged.'
            : 'Correction request logged.',
      );
      await load();
      setSelected(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Review action failed.');
    } finally {
      setBusy(false);
    }
  }

  const filtered = useMemo(() => {
    return providers.filter((p) => {
      if (filter === 'all') return true;
      if (filter === 'corrections') {
        return p.approval_status === 'pending' && Boolean(p.correction_notes);
      }
      return p.approval_status === filter;
    });
  }, [providers, filter]);

  const columns: DataColumn<ProviderEnriched>[] = [
    {
      key: 'business',
      header: 'Applicant',
      sortValue: (r) => r.business_name,
      render: (r) => (
        <div>
          <p className="font-medium text-[#1C2428] dark:text-[#F4EFE6]">{r.business_name}</p>
          <p className="text-[11px] text-[#667076]">
            {r.categoryNames.join(', ') || 'No category selected'}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <div className="flex items-center gap-2">
          <StatusBadge status={r.approval_status} />
          {r.correction_notes ? (
            <StatusBadge status="corrections_requested" label="Corrections" />
          ) : null}
        </div>
      ),
    },
    {
      key: 'submitted',
      header: 'Submitted',
      sortValue: (r) => r.created_at,
      render: (r) => (
        <span className="tabular-nums text-xs text-[#667076]">{formatDate(r.created_at)}</span>
      ),
    },
    {
      key: 'reviewed',
      header: 'Reviewed',
      render: (r) => (
        <span className="tabular-nums text-xs text-[#667076]">{formatDate(r.reviewed_at)}</span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-[#1C2428] dark:text-[#F4EFE6]">
            Provider Applications
          </h1>
          <p className="mt-1 text-sm text-[#5C666C] dark:text-[#9AAAB6]">
            Verify credentials and review the chosen provider type. Approval opens the matching workspace and enables bookings.
          </p>
        </div>
        <button type="button" onClick={() => void load()} className={SECONDARY_BTN_CLASS}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {!hasExtendedCols ? (
        <SchemaNotice
          title="Full onboarding history pending migration"
          message="The provider review schema is unavailable. Check the database migrations before reviewing applications."
          migrations={['202612290002_catalog_services_packages_providers.sql']}
        />
      ) : null}

      <div className="flex flex-wrap gap-2">
        {(
          [
            ['pending', 'Pending'],
            ['corrections', 'Corrections Requested'],
            ['approved', 'Approved'],
            ['rejected', 'Rejected'],
            ['all', 'All'],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setFilter(val)}
            className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              filter === val
                ? 'border-[#1C2428] bg-[#1C2428] text-[#FAF7F2] dark:border-[#E7DEC9] dark:bg-[#E7DEC9] dark:text-[#10222E]'
                : 'border-[#DDD2C1] bg-[#FDFBF7] text-[#4E585E] dark:border-white/15 dark:bg-[#111E28] dark:text-[#A9B7C2]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <DataTable
        rows={filtered}
        columns={columns}
        rowKey={(r) => r.id}
        loading={loading}
        onRowClick={(r) => void openApp(r)}
        emptyTitle="No matching applications"
        emptyDescription="Submitted provider profiles appear here for credential review."
      />

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        variant="drawer"
        size="xl"
        title={selected?.business_name ?? 'Application'}
        subtitle={
          selected
            ? `Owner profile: ${selected.owner_profile_id} · Submitted ${formatDate(selected.created_at)}`
            : undefined
        }
      >
        {selected ? (
          <div className="space-y-6">
            <VendorDetails key={selected.id} id={selected.id} approved={selected.approval_status === 'approved'}/>
            <section className="rounded-xl border border-[#EFE7DA] bg-[#FAF7F2] p-4 text-xs dark:border-white/10 dark:bg-[#0D171F]">
              <dl className="grid gap-3 sm:grid-cols-2">
                <div>
                  <dt className="text-[#667076]">Approval Status</dt>
                  <dd className="mt-1">
                    <StatusBadge status={selected.approval_status} />
                  </dd>
                </div>
                <div>
                  <dt className="text-[#667076]">Categories</dt>
                  <dd className="mt-1 font-medium">
                    {selected.categoryNames.join(', ') || 'None assigned'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#667076]">Phone</dt>
                  <dd className="mt-1">{selected.contact_phone || '—'}</dd>
                </div>
                <div>
                  <dt className="text-[#667076]">Public Display Name</dt>
                  <dd className="mt-1">
                    {selected.publicProfile?.display_name || 'Not submitted'}
                  </dd>
                </div>
              </dl>
              {selected.correction_notes ? (
                <div className="mt-3 rounded-lg border border-[#9A6024]/30 bg-[#FBF3E6] p-3 text-[#664119]">
                  <p className="font-semibold">Latest correction request:</p>
                  <p className="mt-0.5">{selected.correction_notes}</p>
                </div>
              ) : null}
            </section>

            {/* Decision Form */}
            <section className="space-y-4 rounded-xl border border-[#EFE7DA] p-4 dark:border-white/10">
              <h3 className="font-serif text-xl font-medium">Review Decision</h3>
              <p className="text-sm">
                Open and verify the newest credential below before approving. A correction request
                requires a new submission.
              </p>
              <div>
                <label className={FIELD_LABEL_CLASS}>Review / Correction Notes</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Required for requesting corrections; recommended for approve/reject."
                  className={FIELD_INPUT_CLASS}
                />
              </div>
              {hasExtendedCols ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={FIELD_LABEL_CLASS}>Verification Expiry (on Approve)</label>
                    <input
                      type="date"
                      value={expiryDate}
                      onChange={(e) => setExpiryDate(e.target.value)}
                      className={FIELD_INPUT_CLASS}
                    />
                  </div>
                  <p className="self-end text-xs">
                    Publish approved listings separately in Providers.
                  </p>
                </div>
              ) : null}
              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={
                    busy ||
                    selected.approval_status !== 'pending' ||
                    !!selected.correction_requested_at ||
                    documents[0]?.verification_status !== 'verified'
                  }
                  onClick={() => void runAction('approve')}
                  className={PRIMARY_BTN_CLASS}
                >
                  Approve application
                </button>
                {hasExtendedCols ? (
                  <button
                    type="button"
                    disabled={busy || selected.approval_status !== 'pending'}
                    onClick={() => void runAction('request_corrections')}
                    className={SECONDARY_BTN_CLASS}
                  >
                    Request Corrections
                  </button>
                ) : null}
                <button
                  type="button"
                  disabled={busy || selected.approval_status !== 'pending'}
                  onClick={() => void runAction('reject')}
                  className={DANGER_BTN_CLASS}
                >
                  Reject
                </button>
              </div>
            </section>

            {/* Documents */}
            <section className="rounded-xl border border-[#EFE7DA] p-4 dark:border-white/10">
              <h3 className="font-serif text-xl font-medium">
                Submitted Credentials ({documents.length})
              </h3>
              {documents.length === 0 ? (
                <p className="mt-2 text-xs text-[#667076]">No credential documents uploaded yet.</p>
              ) : (
                <ul className="mt-2 divide-y divide-[#EFE7DA] dark:divide-white/8">
                  {documents.map((doc) => (
                    <li
                      key={doc.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs"
                    >
                      <button
                        type="button"
                        className="break-all font-medium underline"
                        onClick={() =>
                          void openCredential(doc.storage_path).catch((e) => toast.error(e.message))
                        }
                      >
                        {doc.file_name}
                      </button>
                      {doc.verification_status === 'pending' && (
                        <button
                          type="button"
                          disabled={busy}
                          className={SECONDARY_BTN_CLASS}
                          onClick={async () => {
                            if (!session) return;
                            setBusy(true);
                            try {
                              await reviewProviderDocument({
                                documentId: doc.id,
                                status: 'verified',
                                reviewedBy: session.user.id,
                                reviewNotes: null,
                              });
                              setDocuments((current) =>
                                current.map((item) =>
                                  item.id === doc.id
                                    ? { ...item, verification_status: 'verified' }
                                    : item,
                                ),
                              );
                              toast.success('Credential verified. Select Approve application to unlock the vendor dashboard.');
                            } catch (error) {
                              toast.error(
                                error instanceof Error ? error.message : 'Verification failed.',
                              );
                            } finally {
                              setBusy(false);
                            }
                          }}
                        >
                          Mark verified
                        </button>
                      )}
                      <StatusBadge status={doc.verification_status} />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Review History */}
            <section className="rounded-xl border border-[#EFE7DA] p-4 dark:border-white/10">
              <h3 className="font-serif text-xl font-medium">Review History</h3>
              {history.length === 0 ? (
                <p className="mt-2 text-xs text-[#667076]">No history entries recorded yet.</p>
              ) : (
                <ul className="mt-2 divide-y divide-[#EFE7DA] dark:divide-white/8">
                  {history.map((h) => (
                    <li key={h.id} className="flex items-start justify-between gap-3 py-2 text-xs">
                      <div>
                        <StatusBadge status={h.action} />
                        {h.notes ? <p className="mt-1 text-[#5C666C]">{h.notes}</p> : null}
                      </div>
                      <span className="tabular-nums text-[11px] text-[#7A848A]">
                        {formatDateTime(h.created_at)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Applicant Notifications Outbox */}
            {notifications.length > 0 ? (
              <section className="rounded-xl border border-[#EFE7DA] p-4 dark:border-white/10">
                <h3 className="font-serif text-xl font-medium">Outcome Notifications Outbox</h3>
                <ul className="mt-2 divide-y divide-[#EFE7DA] dark:divide-white/8">
                  {notifications.map((n) => (
                    <li key={n.id} className="py-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium">{n.subject}</span>
                        <StatusBadge status={n.delivery_status} />
                      </div>
                      <p className="mt-0.5 text-[#667076]">{n.body}</p>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
