import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Pencil, ExternalLink, FileLock2, RefreshCw, Search, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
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
import { formatDate, formatFileSize } from '@/lib/format';
import {
  grantVendorAccess,
  adminUpdateClientProfile,
  fetchClientDetail,
  getClientDocumentSignedUrl,
  listClients,
  setClientAccountStatus,
  type ClientSummary,
} from '@/services/clientsService';
import type { AccountStatus, CaseRow, ClientDocumentMetaRow } from '@/types/database';
import { CASE_STATUS_LABEL } from '@/types/database';

const roleLabels: Record<string, string> = {
  client: 'Client',
  agency_admin: 'Admin',
  provider: 'Vendor',
};
function RoleBadges({ roles }: { roles: string[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {roles.map((role) => (
        <span
          key={role}
          className={`rounded-md px-2 py-1 text-xs font-medium ${
            role === 'agency_admin'
              ? 'bg-purple-100 text-purple-900 dark:bg-purple-400/15 dark:text-purple-200'
              : role === 'provider'
                ? 'bg-amber-100 text-amber-900 dark:bg-amber-400/15 dark:text-amber-200'
                : 'bg-teal-50 text-teal-900 dark:bg-teal-400/15 dark:text-teal-200'
          }`}
        >
          {roleLabels[role] ?? role}
        </span>
      ))}
    </div>
  );
}

export function ClientsPage() {
  const toast = useToast();
  const [clients, setClients] = useState<ClientSummary[]>([]);
  const [hasStatusCol, setHasStatusCol] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [missingSchema, setMissingSchema] = useState(false);

  const [editMode, setEditMode] = useState(false);
  const [roleFilter, setRoleFilter] = useState('all');
  const detailRequest = useRef(0);
  const [details, setDetails] =
    useState<Awaited<ReturnType<typeof fetchClientDetail>>['details']>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AccountStatus>('all');
  const [countryFilter, setCountryFilter] = useState('all');

  const [selected, setSelected] = useState<ClientSummary | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [clientCases, setClientCases] = useState<CaseRow[]>([]);
  const [clientDocs, setClientDocs] = useState<ClientDocumentMetaRow[]>([]);
  const [docsRestricted, setDocsRestricted] = useState(false);

  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editCountry, setEditCountry] = useState('');
  const [saving, setSaving] = useState(false);

  const [confirmStatus, setConfirmStatus] = useState<AccountStatus | null>(null);
  const [statusReason, setStatusReason] = useState('');
  const [statusBusy, setStatusBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await listClients(true);
    setClients(res.clients);
    setHasStatusCol(res.hasAccountStatusCol);
    setError(res.error);
    setMissingSchema(res.missingSchema);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function openClient(client: ClientSummary) {
    const request = ++detailRequest.current;
    setDetails(null);
    setClientCases([]);
    setClientDocs([]);
    setSelected(client);
    setEditName(client.full_name ?? '');
    setEditPhone(client.phone ?? '');
    setEditCountry(client.country_code ?? '');
    setDetailLoading(true);
    const detail = await fetchClientDetail(client.id);
    if (request !== detailRequest.current) return;
    setDetails(detail.details);
    setClientCases(detail.cases);
    setClientDocs(detail.documents);
    setDocsRestricted(detail.docsRestricted);
    setDetailLoading(false);
  }

  const [granting, setGranting] = useState(false);
  async function grantVendor(id: string) {
    if (granting) return;
    setGranting(true);
    try {
      await grantVendorAccess(id);
      setSelected((previous) =>
        previous?.id === id
          ? { ...previous, roles: [...new Set([...previous.roles, 'provider'])] }
          : previous,
      );
      toast.success('Vendor access granted. The client can refresh their portal to start setup.');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Unable to grant vendor access.');
    } finally {
      setGranting(false);
    }
  }

  async function handleSaveProfile(event: FormEvent) {
    event.preventDefault();
    if (!selected) return;
    if (editCountry.trim() && !/^[A-Za-z]{2}$/.test(editCountry.trim())) {
      toast.error('Country code must be a 2-letter ISO code (e.g., US, IN).');
      return;
    }
    setSaving(true);
    try {
      await adminUpdateClientProfile({
        profileId: selected.id,
        fullName: editName,
        phone: editPhone.trim() || null,
        countryCode: editCountry.trim().toUpperCase() || null,
      });
      toast.success('Client profile updated.');
      await load();
      setSelected((prev) =>
        prev
          ? {
              ...prev,
              full_name: editName.trim() || null,
              phone: editPhone.trim() || null,
              country_code: editCountry.trim().toUpperCase() || null,
            }
          : null,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange() {
    if (!selected || !confirmStatus) return;
    setStatusBusy(true);
    try {
      await setClientAccountStatus({
        profileId: selected.id,
        status: confirmStatus,
        reason: statusReason,
      });
      toast.success(`Account marked ${confirmStatus}.`);
      setConfirmStatus(null);
      setStatusReason('');
      await load();
      setSelected((prev) => (prev ? { ...prev, account_status: confirmStatus } : null));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setStatusBusy(false);
    }
  }

  async function handleOpenDoc(doc: ClientDocumentMetaRow) {
    try {
      const url = await getClientDocumentSignedUrl(doc.storage_path, 60);
      window.open(url, '_blank', 'noopener,noreferrer');
      toast.info('Generated 60-second signed link (audit logged).');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to open document.');
    }
  }

  const countries = useMemo(
    () =>
      Array.from(
        new Set(clients.map((c) => c.country_code).filter((c): c is string => Boolean(c))),
      ).sort(),
    [clients],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((c) => {
      if (roleFilter !== 'all' && !c.roles.includes(roleFilter)) return false;
      if (statusFilter !== 'all' && c.account_status !== statusFilter) return false;
      if (countryFilter !== 'all' && c.country_code !== countryFilter) return false;
      if (!q) return true;
      return (
        (c.full_name ?? '').toLowerCase().includes(q) ||
        (c.country_code ?? '').toLowerCase().includes(q) ||
        (c.phone ?? '').toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q)
      );
    });
  }, [clients, search, roleFilter, statusFilter, countryFilter]);

  const columns: DataColumn<ClientSummary>[] = [
    {
      key: 'name',
      header: 'Client',
      sortValue: (r) => r.full_name ?? '',
      render: (r) => (
        <div>
          <p className="font-medium text-[#1C2428] dark:text-[#F4EFE6]">
            {r.full_name?.trim() || 'Unnamed account'}
          </p>
          <p className="font-mono text-[11px] text-[#7A848A]">{r.id.slice(0, 8)}…</p>
        </div>
      ),
    },
    {
      key: 'country',
      header: 'Country',
      sortValue: (r) => r.country_code ?? '',
      render: (r) => r.country_code || '—',
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (r) => r.account_status,
      render: (r) => <StatusBadge status={r.account_status} />,
    },
    {
      key: 'role',
      header: 'Role',
      sortValue: (r) =>
        r.roles
          .map((role) => roleLabels[role])
          .sort()
          .join(', '),
      render: (r) => <RoleBadges roles={r.roles} />,
    },
    {
      key: 'cases',
      header: 'Cases',
      sortValue: (r) => r.caseCount,
      render: (r) => <span className="tabular-nums">{r.caseCount}</span>,
    },
    {
      key: 'joined',
      header: 'Registered',
      sortValue: (r) => r.created_at,
      render: (r) => (
        <span className="tabular-nums text-xs text-[#667076] dark:text-[#96A5B0]">
          {formatDate(r.created_at)}
        </span>
      ),
    },
    ...(editMode
      ? [
          {
            key: 'edit',
            header: 'Edit',
            render: (row: ClientSummary) => (
              <button
                type="button"
                className={SECONDARY_BTN_CLASS}
                onClick={(e) => {
                  e.stopPropagation();
                  void openClient(row);
                }}
              >
                <Pencil size={14} /> Edit profile
              </button>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-[#1C2428] dark:text-[#F4EFE6]">
            Client Management
          </h1>
          <p className="mt-1 text-sm text-[#5C666C] dark:text-[#9AAAB6]">
            {editMode
              ? 'Choose an account to edit its contact details.'
              : 'Manage client profiles, roles and linked cases.'}
          </p>
        </div>
        <div className="flex gap-2 max-sm:w-full max-sm:[&>button]:flex-1">
          <button
            type="button"
            aria-pressed={editMode}
            className={PRIMARY_BTN_CLASS}
            onClick={() => setEditMode((value) => !value)}
          >
            <Pencil size={15} /> {editMode ? 'Done' : 'Edit'}
          </button>
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className={SECONDARY_BTN_CLASS}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {!hasStatusCol ? (
        <SchemaNotice
          title="Extended client controls pending migration"
          message="Basic client listing is live. Run migration 202612290001 to enable account activation/deactivation, audited profile editing, and admin document metadata RLS."
          migrations={['202612290001_admin_core_rbac_audit_staff.sql']}
        />
      ) : null}

      {missingSchema || error ? (
        <div
          role="alert"
          className="rounded-xl border border-[#B84A39]/30 bg-[#F9EAE6] px-4 py-3 text-sm text-[#7D2C20] dark:border-[#DF8A7A]/30 dark:bg-[#2E1A18] dark:text-[#F4C4BC]"
        >
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#E5DDD0] bg-[#FDFBF7] p-3 sm:grid-cols-3 xl:grid-cols-[1fr_auto_auto_auto] dark:border-white/10 dark:bg-[#111E28] [&>select]:min-w-0">
        <div className="relative col-span-full xl:col-span-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A848A]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone, country, or ID…"
            className="h-10 w-full rounded-lg border border-[#E2D8C8] bg-[#FDFBF7] pl-9 pr-3 text-[13px] focus:border-[#B35C43] focus:outline-none dark:border-white/12 dark:bg-[#111E28] dark:text-[#F4EFE6]"
          />
        </div>
        <select
          aria-label="Filter by account status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | AccountStatus)}
          className="h-10 rounded-lg border border-[#E2D8C8] bg-[#FDFBF7] px-3 text-[13px] dark:border-white/12 dark:bg-[#111E28] dark:text-[#F4EFE6]"
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="suspended">Suspended</option>
        </select>
        <select
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="h-10 rounded-lg border border-[#E2D8C8] bg-[#FDFBF7] px-3 text-[13px] dark:border-white/12 dark:bg-[#111E28]"
        >
          <option value="all">All roles</option>
          {Object.entries(roleLabels).map(([role, label]) => (
            <option key={role} value={role}>
              {label}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by country"
          value={countryFilter}
          onChange={(e) => setCountryFilter(e.target.value)}
          className="h-10 rounded-lg border border-[#E2D8C8] bg-[#FDFBF7] px-3 text-[13px] dark:border-white/12 dark:bg-[#111E28] dark:text-[#F4EFE6]"
        >
          <option value="all">All countries</option>
          {countries.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </select>
      </div>

      <DataTable
        key={[search, roleFilter, statusFilter, countryFilter].join('|')}
        rows={filtered}
        columns={columns}
        rowKey={(r) => r.id}
        loading={loading}
        onRowClick={(row) => void openClient(row)}
        emptyTitle="No clients found"
        emptyDescription="Try changing the search or filters."
      />

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        variant="drawer"
        size="lg"
        title={selected?.full_name?.trim() || 'Client Profile'}
        subtitle={
          selected
            ? `Profile ID: ${selected.id} · Joined ${formatDate(selected.created_at)}`
            : undefined
        }
      >
        {selected ? (
          <div className="space-y-6">
            {selected.account_status === 'active' &&
              selected.roles.includes('client') &&
              !selected.roles.includes('agency_admin') &&
              !selected.roles.includes('provider') && (
                <section className="space-y-3 rounded-xl border border-teal-700/20 bg-teal-500/5 p-4 text-sm">
                  <h3 className="font-semibold">Vendor portal access</h3>
                  <p>
                    This client keeps their client account. They can select a provider type and
                    submit credentials. Bookings require separate agency approval.
                  </p>
                  <button
                    type="button"
                    disabled={granting}
                    className={PRIMARY_BTN_CLASS}
                    onClick={() => void grantVendor(selected.id)}
                  >
                    {granting ? 'Granting access...' : 'Grant vendor access'}
                  </button>
                </section>
              )}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#ECE4D7] bg-[#FAF7F2] px-4 py-3 dark:border-white/10 dark:bg-[#0D171F]">
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-medium text-[#667076] dark:text-[#96A5B0]">
                  Account Status:
                </span>
                <StatusBadge status={selected.account_status} />
              </div>
              <RoleBadges roles={selected.roles} />
              {hasStatusCol && !selected.roles.includes('agency_admin') ? (
                <div className="flex flex-wrap gap-2">
                  {selected.account_status !== 'active' ? (
                    <button
                      type="button"
                      onClick={() => setConfirmStatus('active')}
                      className={SECONDARY_BTN_CLASS}
                    >
                      Activate
                    </button>
                  ) : null}
                  {selected.account_status !== 'inactive' ? (
                    <button
                      type="button"
                      onClick={() => setConfirmStatus('inactive')}
                      className={SECONDARY_BTN_CLASS}
                    >
                      Deactivate
                    </button>
                  ) : null}
                  {selected.account_status !== 'suspended' ? (
                    <button
                      type="button"
                      onClick={() => setConfirmStatus('suspended')}
                      className={DANGER_BTN_CLASS}
                    >
                      Suspend
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>

            <form
              onSubmit={(e) => void handleSaveProfile(e)}
              className="space-y-4 rounded-xl border border-[#EFE7DA] p-4 dark:border-white/10"
            >
              <h3 className="font-serif text-xl font-medium">Contact details</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="cli-name" className={FIELD_LABEL_CLASS}>
                    Full Name
                  </label>
                  <input
                    id="cli-name"
                    className={FIELD_INPUT_CLASS}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="cli-country" className={FIELD_LABEL_CLASS}>
                    Country (ISO-2)
                  </label>
                  <input
                    id="cli-country"
                    maxLength={2}
                    className={FIELD_INPUT_CLASS}
                    value={editCountry}
                    onChange={(e) => setEditCountry(e.target.value.toUpperCase())}
                    placeholder="US"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="cli-phone" className={FIELD_LABEL_CLASS}>
                    Phone
                  </label>
                  <input
                    id="cli-phone"
                    className={FIELD_INPUT_CLASS}
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={saving || !hasStatusCol}
                className={PRIMARY_BTN_CLASS}
              >
                {saving ? 'Saving…' : 'Save permitted fields'}
              </button>
            </form>

            {details ? (
              <section className="rounded-xl border border-[#EFE7DA] p-4 dark:border-white/10">
                <h3 className="font-serif text-xl font-medium">Travel Preferences</h3>
                <dl className="mt-3 grid gap-3 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="text-[#667076] dark:text-[#96A5B0]">Care Recipient</dt>
                    <dd className="mt-0.5 font-medium">{details.care_recipient ?? '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-[#667076] dark:text-[#96A5B0]">Residence</dt>
                    <dd className="mt-0.5 font-medium">{details.country_of_residence ?? '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-[#667076] dark:text-[#96A5B0]">Preferred Language</dt>
                    <dd className="mt-0.5 font-medium">{details.preferred_language ?? '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-[#667076] dark:text-[#96A5B0]">Time Zone</dt>
                    <dd className="mt-0.5 font-medium">{details.time_zone ?? '—'}</dd>
                  </div>
                </dl>
              </section>
            ) : null}

            <section className="rounded-xl border border-[#EFE7DA] p-4 dark:border-white/10">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif text-xl font-medium">Linked Cases</h3>
                <Link
                  to="/cases"
                  className="text-xs font-semibold text-[#B35C43] hover:underline dark:text-[#DC8A72]"
                >
                  Open Cases →
                </Link>
              </div>
              {detailLoading ? (
                <p className="mt-3 text-xs text-[#667076]">Loading cases…</p>
              ) : clientCases.length === 0 ? (
                <p className="mt-3 text-xs text-[#667076] dark:text-[#96A5B0]">
                  No cases linked to this client yet.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-[#EFE7DA] dark:divide-white/8">
                  {clientCases.map((c) => (
                    <li
                      key={c.id}
                      className="flex items-center justify-between gap-3 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-medium">
                          {c.case_number} · {c.title}
                        </p>
                        <p className="text-[#667076] dark:text-[#96A5B0]">
                          Updated {formatDate(c.updated_at)}
                        </p>
                      </div>
                      <StatusBadge status={c.status} label={CASE_STATUS_LABEL[c.status]} />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-xl border border-[#EFE7DA] p-4 dark:border-white/10">
              <div className="flex items-center gap-2">
                <FileLock2
                  className="h-4 w-4 text-[#B35C43] dark:text-[#DC8A72]"
                  aria-hidden="true"
                />
                <h3 className="font-serif text-xl font-medium">Private Document Metadata</h3>
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-[11.5px] text-[#667076] dark:text-[#96A5B0]">
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  Files are never preloaded. Opening creates a 60-second signed URL and writes an
                  audit log entry.
                </span>
              </p>
              {detailLoading ? (
                <p className="mt-3 text-xs text-[#667076]">Loading metadata…</p>
              ) : docsRestricted ? (
                <p className="mt-3 text-xs text-[#9A6024] dark:text-[#E0B174]">
                  Document metadata restricted or table not accessible under current RLS.
                </p>
              ) : clientDocs.length === 0 ? (
                <p className="mt-3 text-xs text-[#667076] dark:text-[#96A5B0]">
                  No uploaded documents on file.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-[#EFE7DA] dark:divide-white/8">
                  {clientDocs.map((doc) => (
                    <li
                      key={doc.id}
                      className="flex items-center justify-between gap-3 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium">{doc.file_name}</p>
                        <p className="text-[#667076] dark:text-[#96A5B0]">
                          {doc.category_group.replace(/_/g, ' ')} ·{' '}
                          {formatFileSize(doc.file_size_bytes)} · {formatDate(doc.created_at)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleOpenDoc(doc)}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded border border-[#D8CCB9] px-2.5 py-1 text-[11px] font-semibold hover:bg-[#F3EDE3] dark:border-white/15 dark:hover:bg-white/10"
                      >
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        <span>Signed URL</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmStatus)}
        onClose={() => {
          setConfirmStatus(null);
          setStatusReason('');
        }}
        onConfirm={handleStatusChange}
        busy={statusBusy}
        tone={confirmStatus === 'suspended' ? 'danger' : 'primary'}
        title={`Change account status to ${confirmStatus ?? ''}`}
        description="This action is recorded in security_events and audit_logs."
        confirmLabel="Confirm status change"
      />
    </div>
  );
}
