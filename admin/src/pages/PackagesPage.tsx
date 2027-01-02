import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { History, Plus, RefreshCw } from 'lucide-react';
import { DataTable, type DataColumn } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import {
  FIELD_INPUT_CLASS,
  FIELD_LABEL_CLASS,
  PRIMARY_BTN_CLASS,
  SchemaNotice,
  SECONDARY_BTN_CLASS,
} from '@/components/ui/SchemaNotice';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/ToastProvider';
import {
  formatCurrencyCents,
  formatDateTime,
  parseDollarsToCents,
  slugify,
} from '@/lib/format';
import {
  fetchPackageHistory,
  listPackages,
  listServices,
  savePackage,
  savePackageAddon,
} from '@/services/catalogService';
import type {
  PackageAddonRow,
  PackagePriceHistoryRow,
  PackageRow,
  PackageTier,
  ServiceRow,
} from '@/types/database';

export function PackagesPage() {
  const toast = useToast();
  const [packages, setPackages] = useState<PackageRow[]>([]);
  const [addons, setAddons] = useState<PackageAddonRow[]>([]);
  const [links, setLinks] = useState<{ package_id: string; service_id: string }[]>([]);
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [missingSchema, setMissingSchema] = useState(false);

  const [pkgModal, setPkgModal] = useState(false);
  const [editId, setEditId] = useState<string | undefined>();
  const [tier, setTier] = useState<PackageTier>('basic');
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [summary, setSummary] = useState('');
  const [feeStr, setFeeStr] = useState('');
  const [inclusions, setInclusions] = useState('');
  const [exclusions, setExclusions] = useState('');
  const [disclaimer, setDisclaimer] = useState(
    'Medical treatment, medicines, flights, visa fees, hotels, and other third-party costs are billed separately unless explicitly authorized.',
  );
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [changeReason, setChangeReason] = useState('');

  const [historyPkg, setHistoryPkg] = useState<PackageRow | null>(null);
  const [historyRows, setHistoryRows] = useState<PackagePriceHistoryRow[]>([]);

  const [addonModal, setAddonModal] = useState(false);
  const [addonName, setAddonName] = useState('');
  const [addonFee, setAddonFee] = useState('0');
  const [addonType, setAddonType] = useState<'agency_fee' | 'third_party_estimate'>('agency_fee');
  const [addonPkgId, setAddonPkgId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const [pRes, sRes] = await Promise.all([listPackages(), listServices()]);
    setPackages(pRes.packages);
    setAddons(pRes.addons);
    setLinks(pRes.links);
    setMissingSchema(pRes.missingSchema);
    setServices(sRes.services.filter((s) => !s.is_archived));
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function openPackage(p?: PackageRow) {
    setEditId(p?.id);
    setTier(p?.tier ?? 'basic');
    setName(p?.name ?? '');
    setSlug(p?.slug ?? '');
    setSummary(p?.summary ?? '');
    setFeeStr(
      p && p.agency_fee_cents !== null
        ? (p.agency_fee_cents / 100).toFixed(2)
        : '',
    );
    setInclusions(p ? p.inclusions.join('\n') : '');
    setExclusions(p ? p.exclusions.join('\n') : '');
    setDisclaimer(
      p?.third_party_disclaimer ??
        'Medical treatment, medicines, flights, visa fees, hotels, and other third-party costs are billed separately unless explicitly authorized.',
    );
    setIsActive(p?.is_active ?? true);
    setIsFeatured(p?.is_featured ?? false);
    setServiceIds(
      p ? links.filter((l) => l.package_id === p.id).map((l) => l.service_id) : [],
    );
    setChangeReason('');
    setPkgModal(true);
  }

  async function openHistory(p: PackageRow) {
    setHistoryPkg(p);
    setHistoryRows(await fetchPackageHistory(p.id));
  }

  async function handleSavePkg(e: FormEvent) {
    e.preventDefault();
    const feeCents = feeStr.trim() ? parseDollarsToCents(feeStr) : null;
    if (feeStr.trim() && feeCents === null) {
      toast.error('Enter a valid agency fee or leave blank for custom quote.');
      return;
    }
    try {
      await savePackage({
        id: editId,
        slug: slug.trim() || slugify(name),
        tier,
        name,
        summary: summary || null,
        agencyFeeCents: feeCents,
        inclusions: inclusions
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        exclusions: exclusions
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        thirdPartyDisclaimer: disclaimer,
        isActive,
        isFeatured,
        sortOrder: 0,
        serviceIds,
        changeReason,
      });
      toast.success(editId ? 'Package updated (new pricing version saved).' : 'Package created.');
      setPkgModal(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed.');
    }
  }

  async function handleSaveAddon(e: FormEvent) {
    e.preventDefault();
    const feeCents = parseDollarsToCents(addonFee);
    if (feeCents === null) {
      toast.error('Invalid add-on fee.');
      return;
    }
    try {
      await savePackageAddon({
        packageId: addonPkgId || null,
        name: addonName,
        description: null,
        feeCents,
        feeType: addonType,
        isActive: true,
      });
      toast.success('Add-on created.');
      setAddonModal(false);
      setAddonName('');
      setAddonFee('0');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed.');
    }
  }

  const columns: DataColumn<PackageRow>[] = [
    {
      key: 'name',
      header: 'Package',
      sortValue: (r) => r.name,
      render: (r) => (
        <div>
          <p className="font-medium text-[#1C2428] dark:text-[#F4EFE6]">
            {r.name}
          </p>
          <p className="text-[11px] text-[#667076]">
            {r.tier.toUpperCase()} · v{r.current_version}
          </p>
        </div>
      ),
    },
    {
      key: 'fee',
      header: 'Agency Service Fee',
      sortValue: (r) => r.agency_fee_cents ?? 999999999,
      render: (r) => (
        <span className="tabular-nums font-semibold">
          {formatCurrencyCents(r.agency_fee_cents, r.currency)}
        </span>
      ),
    },
    {
      key: 'inclusions',
      header: 'Inclusions',
      render: (r) => <span className="tabular-nums text-xs">{r.inclusions.length} items</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.is_active ? 'active' : 'inactive'} />,
    },
    {
      key: 'actions',
      header: '',
      render: (r) => (
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void openHistory(r);
            }}
            className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#D8CCB9] px-2.5 py-1 text-[11px] font-semibold hover:bg-[#F3EDE3] dark:border-white/15"
          >
            <History className="h-3 w-3" aria-hidden="true" />
            <span>History</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openPackage(r);
            }}
            className="cursor-pointer rounded border border-[#D8CCB9] px-2.5 py-1 text-[11px] font-semibold hover:bg-[#F3EDE3] dark:border-white/15"
          >
            Edit
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-[#1C2428] dark:text-[#F4EFE6]">
            Packages &amp; Pricing
          </h1>
          <p className="mt-1 text-sm text-[#5C666C] dark:text-[#9AAAB6]">
            Manage Basic, Popular, and Custom concierge tiers with versioned
            pricing history. Agency fees remain strictly separate from
            third-party medical &amp; travel costs.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => void load()} className={SECONDARY_BTN_CLASS}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button type="button" disabled={missingSchema} onClick={() => setAddonModal(true)} className={SECONDARY_BTN_CLASS}>
            New Add-on
          </button>
          <button type="button" disabled={missingSchema} onClick={() => openPackage()} className={PRIMARY_BTN_CLASS}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New Package</span>
          </button>
        </div>
      </div>

      {missingSchema ? (
        <SchemaNotice
          message="Package tables are not yet created in Supabase. Run migration 202612290002 to enable Packages & Pricing."
          migrations={['202612290002_catalog_services_packages_providers.sql']}
        />
      ) : null}

      <DataTable
        rows={packages}
        columns={columns}
        rowKey={(r) => r.id}
        loading={loading}
        emptyTitle="No packages configured"
        emptyDescription="Create Basic, Popular, and Custom concierge packages."
      />

      {addons.length > 0 ? (
        <section className="rounded-xl border border-[#E5DDD0] bg-[#FDFBF7] p-5 dark:border-white/10 dark:bg-[#111E28]">
          <h2 className="font-serif text-xl font-medium">Add-ons ({addons.length})</h2>
          <ul className="mt-3 divide-y divide-[#EFE7DA] dark:divide-white/8">
            {addons.map((a) => (
              <li key={a.id} className="flex items-center justify-between py-2.5 text-xs">
                <div>
                  <p className="font-medium">{a.name}</p>
                  <p className="text-[#667076]">
                    {a.fee_type === 'agency_fee' ? 'Agency fee' : 'Third-party estimate'}
                  </p>
                </div>
                <span className="tabular-nums font-semibold">
                  {formatCurrencyCents(a.fee_cents, a.currency)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <Modal open={pkgModal} onClose={() => setPkgModal(false)} title={editId ? 'Edit Package (creates new version)' : 'New Package'} size="lg">
        <form onSubmit={(e) => void handleSavePkg(e)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className={FIELD_LABEL_CLASS}>Tier</label>
              <select className={FIELD_INPUT_CLASS} value={tier} onChange={(e) => setTier(e.target.value as PackageTier)}>
                <option value="basic">Basic</option>
                <option value="popular">Popular</option>
                <option value="custom">Custom</option>
              </select>
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Name *</label>
              <input required className={FIELD_INPUT_CLASS} value={name} onChange={(e) => { setName(e.target.value); if (!editId) setSlug(slugify(e.target.value)); }} />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Agency Fee USD (blank = Custom)</label>
              <input className={FIELD_INPUT_CLASS} value={feeStr} onChange={(e) => setFeeStr(e.target.value)} placeholder="e.g., 999.99" />
            </div>
          </div>
          <div>
            <label className={FIELD_LABEL_CLASS}>Summary</label>
            <input className={FIELD_INPUT_CLASS} value={summary} onChange={(e) => setSummary(e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={FIELD_LABEL_CLASS}>Inclusions (one per line)</label>
              <textarea rows={4} className={FIELD_INPUT_CLASS} value={inclusions} onChange={(e) => setInclusions(e.target.value)} />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Exclusions (one per line)</label>
              <textarea rows={4} className={FIELD_INPUT_CLASS} value={exclusions} onChange={(e) => setExclusions(e.target.value)} />
            </div>
          </div>
          <div>
            <label className={FIELD_LABEL_CLASS}>Third-Party Cost Disclaimer</label>
            <textarea rows={2} className={FIELD_INPUT_CLASS} value={disclaimer} onChange={(e) => setDisclaimer(e.target.value)} />
          </div>
          {services.length > 0 ? (
            <div>
              <p className={FIELD_LABEL_CLASS}>Linked Services</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {services.map((s) => {
                  const active = serviceIds.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() =>
                        setServiceIds((prev) =>
                          active ? prev.filter((id) => id !== s.id) : [...prev, s.id],
                        )
                      }
                      className={`cursor-pointer rounded-full border px-3 py-1 text-xs ${
                        active
                          ? 'border-[#1C2428] bg-[#1C2428] text-[#FAF7F2] dark:border-[#E7DEC9] dark:bg-[#E7DEC9] dark:text-[#10222E]'
                          : 'border-[#DDD2C1] dark:border-white/15'
                      }`}
                    >
                      {s.name}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
          {editId ? (
            <div>
              <label className={FIELD_LABEL_CLASS}>Pricing Change Reason</label>
              <input className={FIELD_INPUT_CLASS} value={changeReason} onChange={(e) => setChangeReason(e.target.value)} placeholder="Recorded in package_price_history" />
            </div>
          ) : null}
          <div className="flex items-center gap-6 text-xs">
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} /> Active</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} /> Featured</label>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPkgModal(false)} className={SECONDARY_BTN_CLASS}>Cancel</button>
            <button type="submit" className={PRIMARY_BTN_CLASS}>Save Package</button>
          </div>
        </form>
      </Modal>

      <Modal open={addonModal} onClose={() => setAddonModal(false)} title="New Add-on">
        <form onSubmit={(e) => void handleSaveAddon(e)} className="space-y-4">
          <div>
            <label className={FIELD_LABEL_CLASS}>Name *</label>
            <input required className={FIELD_INPUT_CLASS} value={addonName} onChange={(e) => setAddonName(e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={FIELD_LABEL_CLASS}>Fee (USD)</label>
              <input className={FIELD_INPUT_CLASS} value={addonFee} onChange={(e) => setAddonFee(e.target.value)} />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Fee Type</label>
              <select className={FIELD_INPUT_CLASS} value={addonType} onChange={(e) => setAddonType(e.target.value as 'agency_fee' | 'third_party_estimate')}>
                <option value="agency_fee">Agency fee</option>
                <option value="third_party_estimate">Third-party estimate</option>
              </select>
            </div>
          </div>
          <div>
            <label className={FIELD_LABEL_CLASS}>Package (optional)</label>
            <select className={FIELD_INPUT_CLASS} value={addonPkgId} onChange={(e) => setAddonPkgId(e.target.value)}>
              <option value="">Global add-on</option>
              {packages.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddonModal(false)} className={SECONDARY_BTN_CLASS}>Cancel</button>
            <button type="submit" className={PRIMARY_BTN_CLASS}>Save Add-on</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(historyPkg)} onClose={() => setHistoryPkg(null)} title={historyPkg ? `Pricing History · ${historyPkg.name}` : 'History'}>
        {historyRows.length === 0 ? (
          <p className="text-xs text-[#667076]">No previous pricing versions recorded yet (current v{historyPkg?.current_version}).</p>
        ) : (
          <ul className="divide-y divide-[#EFE7DA] dark:divide-white/8">
            {historyRows.map((h) => (
              <li key={h.id} className="py-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">v{h.version} · {formatCurrencyCents(h.agency_fee_cents, h.currency)}</span>
                  <span className="tabular-nums text-[#7A848A]">{formatDateTime(h.created_at)}</span>
                </div>
                {h.change_reason ? <p className="mt-1 text-[#667076]">{h.change_reason}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </Modal>
    </div>
  );
}
