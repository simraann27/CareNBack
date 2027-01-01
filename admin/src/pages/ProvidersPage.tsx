import { VendorDetails } from '@/components/VendorDetails';
import { publicWebsite, type DirectoryDetails } from '../../../shared/serviceDirectory';
import { adminEnv } from '@/lib/env';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { RefreshCw, Search, Trash2 } from 'lucide-react';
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
import { useAuth } from '@/hooks/useAuth';
import { formatDate, isExpired, isExpiringSoon } from '@/lib/format';
import {
  openCredential,
  addProviderAffiliation,
  fetchProviderDetail,
  listProviders,
  processProviderApplication,
  removeProviderAffiliation,
  reviewProviderDocument,
  setProviderCategories,
  setProviderPublished,
  updateProviderDetails,
  upsertProviderPublicProfile,
  type ProviderEnriched,
} from '@/services/providersService';
import {
  PROVIDER_CATEGORIES_STANDARD,
  type ProviderAffiliationRow,
  type ProviderApprovalStatus,
  type ProviderDocumentRow,
  type ProviderDocumentStatus,
  type ServiceCategoryRow,
} from '@/types/database';

function DirectoryFields({ value }: { value: DirectoryDetails }) {
  return (
    <fieldset className="grid gap-3 rounded-xl border border-current/15 p-4 sm:grid-cols-2">
      <legend className="px-2 font-semibold">Public directory details</legend>
      <p className="text-sm sm:col-span-2">Use a business number approved for public calls. Leave prices blank for quote-only services.</p>
      <label className={FIELD_LABEL_CLASS}>Public city or area
        <input className={FIELD_INPUT_CLASS} name="directory_city" minLength={2} maxLength={80}
          defaultValue={value.directory_city ?? ''} />
      </label>
      <label className={FIELD_LABEL_CLASS}>Public phone
        <input className={FIELD_INPUT_CLASS} name="directory_phone" type="tel" pattern="[+][1-9][0-9]{7,14}"
          title="Include + and country code, without spaces" placeholder="+91…" defaultValue={value.directory_phone ?? ''} />
      </label>
      <label className={FIELD_LABEL_CLASS + ' sm:col-span-2'}>Service and unit
        <input className={FIELD_INPUT_CLASS} name="directory_service" minLength={2} maxLength={100}
          placeholder="Standard room per night" defaultValue={value.directory_service ?? ''} />
      </label>
      <label className={FIELD_LABEL_CLASS}>Starting price
        <input className={FIELD_INPUT_CLASS} name="directory_price" type="number" min="0" max="999999999.99"
          step="0.01" defaultValue={value.directory_price_cents == null ? '' : value.directory_price_cents / 100} />
      </label>
      <label className={FIELD_LABEL_CLASS}>Currency
        <select className={FIELD_INPUT_CLASS} name="directory_currency" defaultValue={value.directory_currency ?? 'INR'}>
          <option>INR</option><option>USD</option>
        </select>
      </label>
    </fieldset>
  );
}

export function ProvidersPage() {
  const directoryOrigin = location.hostname === '127.0.0.1' && location.port === '5212'
    ? 'http://127.0.0.1:5211' : adminEnv.publicSiteUrl;
  const { session } = useAuth();
  const toast = useToast();

  const [providers, setProviders] = useState<ProviderEnriched[]>([]);
  const [categories, setCategories] = useState<ServiceCategoryRow[]>([]);
  const [hasExtendedCols, setHasExtendedCols] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ProviderApprovalStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [selected, setSelected] = useState<ProviderEnriched | null>(null);
  const [documents, setDocuments] = useState<ProviderDocumentRow[]>([]);
  const [affiliations, setAffiliations] = useState<ProviderAffiliationRow[]>([]);
  const [extendedMissing, setExtendedMissing] = useState(false);

  const [editBusiness, setEditBusiness] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editExpiry, setEditExpiry] = useState('');
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editWebsite, setEditWebsite] = useState('');
  const [editCatIds, setEditCatIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const [affTargetId, setAffTargetId] = useState('');
  const [affType, setAffType] =
    useState<ProviderAffiliationRow['relationship_type']>('partner_hospital');

  const [confirmAction, setConfirmAction] = useState<'suspend' | 'reactivate' | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await listProviders();
    setProviders(res.providers);
    setCategories(res.categories);
    setHasExtendedCols(res.hasExtendedCols);
    setError(res.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function openProvider(p: ProviderEnriched) {
    setSelected(p);
    setEditBusiness(p.business_name);
    setEditPhone(p.contact_phone ?? '');
    setEditEmail(p.email ?? '');
    setEditCity(p.city_label ?? 'Delhi NCR');
    setEditExpiry(p.verification_expires_at ?? '');
    setEditDisplayName(p.publicProfile?.display_name ?? p.business_name);
    setEditDescription(p.publicProfile?.description ?? '');
    setEditWebsite(p.publicProfile?.website_url ?? '');
    setEditCatIds(p.categoryIds);
    const detail = await fetchProviderDetail(p.id);
    setDocuments(detail.documents);
    setAffiliations(detail.affiliations);
    setExtendedMissing(detail.extendedMissing);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!selected) return;
    if (editWebsite.trim() && !publicWebsite(editWebsite.trim())) {
      toast.error('Public website URL must start with https://');
      return;
    }
    if (!editCatIds.length || !editDisplayName.trim()) {
      toast.error('Choose a category and enter a public display name.');
      return;
    }
    const form = new FormData(e.currentTarget as HTMLFormElement);
    const field = (name: string) => String(form.get(name) ?? '').trim();
    let directory: DirectoryDetails | undefined;
    if (form.has('directory_city')) {
      const price = field('directory_price');
      if (price && !field('directory_service')) {
        toast.error('Name the service this price covers.');
        return;
      }
      directory = {
        directory_city: field('directory_city') || null,
        directory_phone: field('directory_phone') || null,
        directory_service: field('directory_service') || null,
        directory_price_cents: price ? Math.round(Number(price) * 100) : null,
        directory_currency: price ? (field('directory_currency') === 'INR' ? 'INR' : 'USD') : null,
      };
    }
    setSaving(true);
    try {
      await updateProviderDetails(
        selected.id,
        {
          business_name: editBusiness.trim(),
          contact_phone: editPhone.trim() || null,
          email: editEmail.trim() || null,
          city_label: editCity.trim() || 'Delhi NCR',
          verification_expires_at: editExpiry || null,
        },
        hasExtendedCols,
      );
      if (editDisplayName.trim()) {
        await upsertProviderPublicProfile({
          existing: Boolean(selected.publicProfile),
          directory,
          providerProfileId: selected.id,
          displayName: editDisplayName,
          description: editDescription || null,
          websiteUrl: editWebsite || null,
        });
      }
      await setProviderCategories(selected.id, editCatIds, selected.categoryIds);
      toast.success('Provider details saved.');
      setSelected(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish(p: ProviderEnriched) {
    const next = !p.publicProfile?.is_published;
    try {
      await setProviderPublished(p.id, next);
      toast.success(next ? 'Provider published publicly.' : 'Provider unpublished.');
      await load();
      setSelected((prev) =>
        prev && prev.id === p.id && prev.publicProfile
          ? { ...prev, publicProfile: { ...prev.publicProfile, is_published: next } }
          : prev,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Publish update failed.');
    }
  }

  async function handleConfirmStatus() {
    if (!selected || !confirmAction) return;
    try {
      await processProviderApplication({
        providerProfileId: selected.id,
        action: confirmAction,
        notes: `${confirmAction} from Provider Directory`,
      });
      toast.success(
        confirmAction === 'suspend' ? 'Provider suspended & unpublished.' : 'Provider reactivated.',
      );
      setConfirmAction(null);
      await load();
      setSelected(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed.');
    }
  }

  async function handleDocStatus(docId: string, status: ProviderDocumentStatus) {
    if (!selected) return;
    try {
      await reviewProviderDocument({
        documentId: docId,
        status,
        reviewNotes: null,
        reviewedBy: session?.user.id ?? null,
      });
      const detail = await fetchProviderDetail(selected.id);
      setDocuments(detail.documents);
      toast.success(`Document marked ${status}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Review failed.');
    }
  }

  async function handleAddAffiliation() {
    if (!selected || !affTargetId) return;
    try {
      await addProviderAffiliation({
        providerProfileId: selected.id,
        affiliatedProviderId: affTargetId,
        relationshipType: affType,
        notes: null,
      });
      setAffTargetId('');
      const detail = await fetchProviderDetail(selected.id);
      setAffiliations(detail.affiliations);
      toast.success('Affiliation linked.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not link affiliation.');
    }
  }

  const providerNameMap = useMemo(
    () => new Map(providers.map((p) => [p.id, p.business_name])),
    [providers],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return providers.filter((p) => {
      if (statusFilter !== 'all' && p.approval_status !== statusFilter) return false;
      if (categoryFilter !== 'all' && !p.categoryIds.includes(categoryFilter)) return false;
      if (!q) return true;
      return (
        p.business_name.toLowerCase().includes(q) ||
        (p.publicProfile?.display_name ?? '').toLowerCase().includes(q) ||
        p.categoryNames.some((n) => n.toLowerCase().includes(q))
      );
    });
  }, [providers, search, statusFilter, categoryFilter]);

  const columns: DataColumn<ProviderEnriched>[] = [
    {
      key: 'name',
      header: 'Provider',
      sortValue: (r) => r.business_name,
      render: (r) => (
        <div>
          <p className="font-medium text-[#1C2428] dark:text-[#F4EFE6]">
            {r.business_name}
          </p>
          <p className="text-[11px] text-[#667076] dark:text-[#96A5B0]">
            {r.categoryNames.join(', ') || 'No category assigned'}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Verification',
      sortValue: (r) => r.approval_status,
      render: (r) => <StatusBadge status={r.approval_status} />,
    },
    {
      key: 'listing',
      header: 'Public Listing',
      render: (r) => (
        <StatusBadge
          status={r.publicProfile?.is_published ? 'published' : 'draft'}
          label={r.publicProfile?.is_published ? 'Published' : 'Hidden'}
        />
      ),
    },
    {
      key: 'expiry',
      header: 'Expiry',
      sortValue: (r) => r.verification_expires_at ?? '',
      render: (r) => {
        if (!r.verification_expires_at) return <span className="text-[#7A848A]">—</span>;
        const exp = isExpired(r.verification_expires_at);
        const soon = isExpiringSoon(r.verification_expires_at, 30);
        return (
          <span
            className={`tabular-nums text-xs ${
              exp
                ? 'font-semibold text-[#9E3929] dark:text-[#F0ADA2]'
                : soon
                  ? 'font-semibold text-[#9A6024] dark:text-[#E0B174]'
                  : 'text-[#667076]'
            }`}
          >
            {formatDate(r.verification_expires_at)}
            {exp ? ' (Expired)' : soon ? ' (Soon)' : ''}
          </span>
        );
      },
    },
    {
      key: 'updated',
      header: 'Updated',
      sortValue: (r) => r.updated_at,
      render: (r) => (
        <span className="tabular-nums text-xs text-[#667076]">
          {formatDate(r.updated_at)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-[#1C2428] dark:text-[#F4EFE6]">
            Provider Directory
          </h1>
          <p className="mt-1 text-sm text-[#5C666C] dark:text-[#9AAAB6]">
            Partner categories ({PROVIDER_CATEGORIES_STANDARD.join(', ')}). Only approved &amp; published listings appear publicly.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {directoryOrigin && <a className={SECONDARY_BTN_CLASS} target="_blank" rel="noopener noreferrer"
            href={directoryOrigin + '/directory'}>
            Public directory
          </a>}
          <button type="button" onClick={() => void load()} className={SECONDARY_BTN_CLASS}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <Link to="/providers/applications" className={PRIMARY_BTN_CLASS}>
            Applications Queue
          </Link>
        </div>
      </div>

      {!hasExtendedCols ? (
        <SchemaNotice
          title="Extended provider fields pending migration"
          message="Core provider verification & publish controls work now. Run migration 202612290002 to enable expiry tracking, credential reviews, and hospital/doctor affiliations."
          migrations={['202612290002_catalog_services_packages_providers.sql']}
        />
      ) : null}

      {error ? (
        <p role="alert" className="rounded-xl border border-[#B84A39]/30 bg-[#F9EAE6] px-4 py-3 text-sm text-[#7D2C20]">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-56 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A848A]" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search providers or categories…"
            className="h-10 w-full rounded-lg border border-[#E2D8C8] bg-[#FDFBF7] pl-9 pr-3 text-[13px] dark:border-white/12 dark:bg-[#111E28]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | ProviderApprovalStatus)}
          className="h-10 rounded-lg border border-[#E2D8C8] bg-[#FDFBF7] px-3 text-[13px] dark:border-white/12 dark:bg-[#111E28]"
        >
          <option value="all">All statuses</option>
          <option value="approved">Approved</option>
          <option value="pending">Pending</option>
          <option value="rejected">Rejected</option>
          <option value="suspended">Suspended</option>
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-10 rounded-lg border border-[#E2D8C8] bg-[#FDFBF7] px-3 text-[13px] dark:border-white/12 dark:bg-[#111E28]"
        >
          <option value="all">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <DataTable
        rows={filtered}
        columns={columns}
        rowKey={(r) => r.id}
        loading={loading}
        onRowClick={(r) => void openProvider(r)}
        emptyTitle="No providers found"
        emptyDescription="Providers submitted to public.provider_profiles will appear here."
      />

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        variant="drawer"
        size="xl"
        title={selected?.business_name ?? 'Provider'}
        subtitle={selected ? `Status: ${selected.approval_status}` : undefined}
      >
        {selected ? (
          <div className="space-y-6">
            <VendorDetails key={selected.id} id={selected.id} approved={selected.approval_status === 'approved'}/>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EFE7DA] bg-[#FAF7F2] p-4 dark:border-white/10 dark:bg-[#0D171F]">
              <div className="flex items-center gap-2">
                <StatusBadge status={selected.approval_status} />
                <StatusBadge
                  status={selected.publicProfile?.is_published ? 'published' : 'draft'}
                  label={selected.publicProfile?.is_published ? 'Published' : 'Hidden'}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {selected.approval_status === 'approved' ? (
                  <button
                    type="button"
                    onClick={() => void handleTogglePublish(selected)}
                    className={SECONDARY_BTN_CLASS}
                  >
                    {selected.publicProfile?.is_published ? 'Unpublish' : 'Publish'}
                  </button>
                ) : null}
                {selected.approval_status === 'approved' ? (
                  <button
                    type="button"
                    onClick={() => setConfirmAction('suspend')}
                    className={DANGER_BTN_CLASS}
                  >
                    Suspend
                  </button>
                ) : selected.approval_status === 'suspended' ? (
                  <button
                    type="button"
                    onClick={() => setConfirmAction('reactivate')}
                    className={PRIMARY_BTN_CLASS}
                  >
                    Reactivate
                  </button>
                ) : null}
              </div>
            </div>

            <form
              onSubmit={(e) => void handleSave(e)}
              className="space-y-4 rounded-xl border border-[#EFE7DA] p-4 dark:border-white/10"
            >
              <h3 className="font-serif text-xl font-medium">
                Profile &amp; Public Listing
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={FIELD_LABEL_CLASS}>Business Name</label>
                  <input required className={FIELD_INPUT_CLASS} value={editBusiness} onChange={(e) => setEditBusiness(e.target.value)} />
                </div>
                <div>
                  <label className={FIELD_LABEL_CLASS}>Public Display Name</label>
                  <input className={FIELD_INPUT_CLASS} value={editDisplayName} onChange={(e) => setEditDisplayName(e.target.value)} />
                </div>
                <div>
                  <label className={FIELD_LABEL_CLASS}>Private contact phone</label>
                  <input className={FIELD_INPUT_CLASS} value={editPhone} onChange={(e) => setEditPhone(e.target.value)} />
                </div>
                <div>
                  <label className={FIELD_LABEL_CLASS}>Public HTTPS website</label>
                  <input className={FIELD_INPUT_CLASS} value={editWebsite} onChange={(e) => setEditWebsite(e.target.value)} placeholder="https://…" />
                </div>
                {hasExtendedCols ? (
                  <>
                    <div>
                      <label className={FIELD_LABEL_CLASS}>Email</label>
                      <input type="email" className={FIELD_INPUT_CLASS} value={editEmail} onChange={(e) => setEditEmail(e.target.value)} />
                    </div>
                    <div>
                      <label className={FIELD_LABEL_CLASS}>City / Market</label>
                      <input className={FIELD_INPUT_CLASS} value={editCity} onChange={(e) => setEditCity(e.target.value)} />
                    </div>
                    <div>
                      <label className={FIELD_LABEL_CLASS}>Verification Expiry</label>
                      <input type="date" className={FIELD_INPUT_CLASS} value={editExpiry} onChange={(e) => setEditExpiry(e.target.value)} />
                    </div>
                  </>
                ) : null}
                <div className="sm:col-span-2">
                  <label className={FIELD_LABEL_CLASS}>Public Description</label>
                  <textarea rows={2} className={FIELD_INPUT_CLASS} value={editDescription} onChange={(e) => setEditDescription(e.target.value)} />
                </div>
              </div>

              {selected.publicProfile && 'directory_city' in selected.publicProfile && (
                <DirectoryFields key={selected.id} value={selected.publicProfile} />
              )}
              {categories.length > 0 ? (
                <div>
                  <p className={FIELD_LABEL_CLASS}>Categories</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {categories.map((cat) => {
                      const active = editCatIds.includes(cat.id);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() =>
                            setEditCatIds((prev) =>
                              active ? prev.filter((id) => id !== cat.id) : [...prev, cat.id],
                            )
                          }
                          className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium ${
                            active
                              ? 'border-[#1C2428] bg-[#1C2428] text-[#FAF7F2] dark:border-[#E7DEC9] dark:bg-[#E7DEC9] dark:text-[#10222E]'
                              : 'border-[#DDD2C1] dark:border-white/15'
                          }`}
                        >
                          {cat.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              <button type="submit" disabled={saving} className={PRIMARY_BTN_CLASS}>
                {saving ? 'Saving…' : 'Save Provider'}
              </button>
            </form>

            {!extendedMissing ? (
              <>
                <section className="rounded-xl border border-[#EFE7DA] p-4 dark:border-white/10">
                  <h3 className="font-serif text-xl font-medium">
                    Credential Documents
                  </h3>
                  {documents.length === 0 ? (
                    <p className="mt-2 text-xs text-[#667076]">
                      No verification documents recorded.
                    </p>
                  ) : (
                    <ul className="mt-3 divide-y divide-[#EFE7DA] dark:divide-white/8">
                      {documents.map((doc) => (
                        <li key={doc.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs">
                          <div>
                            <button type="button" className="font-medium underline" onClick={() => void openCredential(doc.storage_path).catch(e => toast.error(e.message))}>{doc.file_name}</button>
                            <p className="text-[#667076]">
                              {doc.document_type}
                              {doc.expires_at ? ` · Expires ${formatDate(doc.expires_at)}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <StatusBadge status={doc.verification_status} />
                            <select
                              value={doc.verification_status}
                              onChange={(e) =>
                                void handleDocStatus(doc.id, e.target.value as ProviderDocumentStatus)
                              }
                              className="rounded border border-[#DDD2C1] bg-[#FAF7F2] px-2 py-1 text-[11px] dark:border-white/14 dark:bg-[#0D171F]"
                            >
                              <option value="pending">Pending</option>
                              <option value="verified">Verified</option>
                              <option value="rejected">Rejected</option>
                              <option value="expired">Expired</option>
                            </select>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section className="rounded-xl border border-[#EFE7DA] p-4 dark:border-white/10">
                  <h3 className="font-serif text-xl font-medium">
                    Hospital &amp; Doctor Affiliations
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <select
                      value={affTargetId}
                      onChange={(e) => setAffTargetId(e.target.value)}
                      className="h-9 flex-1 min-w-44 rounded-lg border border-[#DDD2C1] bg-[#FAF7F2] px-2.5 text-xs dark:border-white/14 dark:bg-[#0D171F]"
                    >
                      <option value="">Select partner provider…</option>
                      {providers
                        .filter((p) => p.id !== selected.id)
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.business_name}
                          </option>
                        ))}
                    </select>
                    <select
                      value={affType}
                      onChange={(e) =>
                        setAffType(
                          e.target.value as ProviderAffiliationRow['relationship_type'],
                        )
                      }
                      className="h-9 rounded-lg border border-[#DDD2C1] bg-[#FAF7F2] px-2.5 text-xs dark:border-white/14 dark:bg-[#0D171F]"
                    >
                      <option value="partner_hospital">Partner hospital</option>
                      <option value="attending_doctor">Attending doctor</option>
                      <option value="referral_lab">Referral lab</option>
                      <option value="preferred_hotel">Preferred hotel</option>
                      <option value="transport_partner">Transport partner</option>
                      <option value="other">Other</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => void handleAddAffiliation()}
                      className={SECONDARY_BTN_CLASS}
                    >
                      Link
                    </button>
                  </div>
                  <ul className="mt-3 divide-y divide-[#EFE7DA] dark:divide-white/8">
                    {affiliations.map((a) => (
                      <li key={a.id} className="flex items-center justify-between py-2 text-xs">
                        <span>
                          <strong>{providerNameMap.get(a.affiliated_provider_id) ?? a.affiliated_provider_id}</strong>{' '}
                          · {a.relationship_type.replace(/_/g, ' ')}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void removeProviderAffiliation(a.id).then(async () => {
                              const d = await fetchProviderDetail(selected.id);
                              setAffiliations(d.affiliations);
                            })
                          }
                          aria-label="Remove affiliation"
                          className="cursor-pointer rounded p-1 text-[#9E3929] hover:bg-[#F9EAE6]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              </>
            ) : null}
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmStatus}
        tone={confirmAction === 'suspend' ? 'danger' : 'primary'}
        title={confirmAction === 'suspend' ? 'Suspend provider?' : 'Reactivate provider?'}
        description={
          confirmAction === 'suspend'
            ? 'Suspending immediately unpublishes the provider from public listings and records an audit event.'
            : 'Reactivating restores approved status. Publication remains an explicit separate step.'
        }
        confirmLabel={confirmAction === 'suspend' ? 'Suspend & Unpublish' : 'Reactivate'}
      />
    </div>
  );
}
