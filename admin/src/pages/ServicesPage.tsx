import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Archive, Plus, RefreshCw } from 'lucide-react';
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
  parseDollarsToCents,
  slugify,
} from '@/lib/format';
import {
  listServices,
  saveCategory,
  saveService,
} from '@/services/catalogService';
import type {
  ServiceAvailabilityStatus,
  ServiceCategoryRow,
  ServiceRow,
} from '@/types/database';

export function ServicesPage() {
  const toast = useToast();
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [categories, setCategories] = useState<ServiceCategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [missingSchema, setMissingSchema] = useState(false);
  const [tab, setTab] = useState<'services' | 'categories'>('services');

  const [svcModal, setSvcModal] = useState(false);
  const [editSvcId, setEditSvcId] = useState<string | undefined>();
  const [svcCatId, setSvcCatId] = useState('');
  const [svcName, setSvcName] = useState('');
  const [svcSlug, setSvcSlug] = useState('');
  const [svcDesc, setSvcDesc] = useState('');
  const [svcFee, setSvcFee] = useState('0');
  const [svcAvail, setSvcAvail] = useState<ServiceAvailabilityStatus>('available');
  const [svcVisible, setSvcVisible] = useState(true);

  const [catModal, setCatModal] = useState(false);
  const [editCatId, setEditCatId] = useState<string | undefined>();
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catActive, setCatActive] = useState(true);
  const [catOrder, setCatOrder] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await listServices();
    setServices(res.services);
    setCategories(res.categories);
    setMissingSchema(res.missingSchema);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function openService(s?: ServiceRow) {
    setEditSvcId(s?.id);
    setSvcCatId(s?.category_id ?? categories[0]?.id ?? '');
    setSvcName(s?.name ?? '');
    setSvcSlug(s?.slug ?? '');
    setSvcDesc(s?.description ?? '');
    setSvcFee(s ? (s.default_agency_fee_cents / 100).toFixed(2) : '0.00');
    setSvcAvail(s?.availability_status ?? 'available');
    setSvcVisible(s?.is_visible ?? true);
    setSvcModal(true);
  }

  function openCategory(c?: ServiceCategoryRow) {
    setEditCatId(c?.id);
    setCatName(c?.name ?? '');
    setCatSlug(c?.slug ?? '');
    setCatDesc(c?.description ?? '');
    setCatActive(c?.is_active ?? true);
    setCatOrder(c?.sort_order ?? categories.length);
    setCatModal(true);
  }

  async function handleSaveService(e: FormEvent) {
    e.preventDefault();
    const feeCents = parseDollarsToCents(svcFee);
    if (feeCents === null) {
      toast.error('Enter a valid agency fee amount.');
      return;
    }
    try {
      await saveService({
        id: editSvcId,
        categoryId: svcCatId,
        slug: svcSlug.trim() || slugify(svcName),
        name: svcName,
        description: svcDesc || null,
        availabilityStatus: svcAvail,
        isVisible: svcVisible,
        isArchived: svcAvail === 'archived',
        defaultAgencyFeeCents: feeCents,
        sortOrder: 0,
      });
      toast.success('Service saved.');
      setSvcModal(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed.');
    }
  }

  async function handleSaveCategory(e: FormEvent) {
    e.preventDefault();
    try {
      await saveCategory({
        id: editCatId,
        slug: catSlug.trim() || slugify(catName),
        name: catName,
        description: catDesc || null,
        isActive: catActive,
        sortOrder: catOrder,
      });
      toast.success('Category saved.');
      setCatModal(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed.');
    }
  }

  async function handleArchive(s: ServiceRow) {
    try {
      await saveService({
        id: s.id,
        categoryId: s.category_id,
        slug: s.slug,
        name: s.name,
        description: s.description,
        availabilityStatus: s.is_archived ? 'available' : 'archived',
        isVisible: s.is_archived,
        isArchived: !s.is_archived,
        defaultAgencyFeeCents: s.default_agency_fee_cents,
        sortOrder: s.sort_order,
      });
      toast.success(s.is_archived ? 'Service restored.' : 'Service archived.');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Archive failed.');
    }
  }

  const serviceColumns: DataColumn<ServiceRow>[] = [
    {
      key: 'name',
      header: 'Service',
      sortValue: (r) => r.name,
      render: (r) => (
        <div>
          <p className="font-medium text-[#1C2428] dark:text-[#F4EFE6]">
            {r.name}
          </p>
          <p className="text-[11px] text-[#667076]">
            {r.category?.name ?? '—'} · <code>{r.slug}</code>
          </p>
        </div>
      ),
    },
    {
      key: 'fee',
      header: 'Default Agency Fee',
      sortValue: (r) => r.default_agency_fee_cents,
      render: (r) => (
        <span className="tabular-nums">
          {formatCurrencyCents(r.default_agency_fee_cents, r.currency)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Availability',
      render: (r) => <StatusBadge status={r.availability_status} />,
    },
    {
      key: 'visibility',
      header: 'Visible',
      render: (r) => (
        <StatusBadge
          status={r.is_visible && !r.is_archived ? 'active' : 'inactive'}
          label={r.is_visible && !r.is_archived ? 'Visible' : 'Hidden'}
        />
      ),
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
              openService(r);
            }}
            className="cursor-pointer rounded border border-[#D8CCB9] px-2.5 py-1 text-[11px] font-semibold hover:bg-[#F3EDE3] dark:border-white/15"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void handleArchive(r);
            }}
            className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#D8CCB9] px-2.5 py-1 text-[11px] font-semibold hover:bg-[#F3EDE3] dark:border-white/15"
          >
            <Archive className="h-3 w-3" aria-hidden="true" />
            <span>{r.is_archived ? 'Restore' : 'Archive'}</span>
          </button>
        </div>
      ),
    },
  ];

  const categoryColumns: DataColumn<ServiceCategoryRow>[] = [
    {
      key: 'name',
      header: 'Category',
      sortValue: (r) => r.sort_order,
      render: (r) => (
        <div>
          <p className="font-medium text-[#1C2428] dark:text-[#F4EFE6]">
            {r.name}
          </p>
          <p className="text-[11px] text-[#667076]">
            <code>{r.slug}</code>
          </p>
        </div>
      ),
    },
    {
      key: 'desc',
      header: 'Description',
      render: (r) => (
        <span className="text-xs text-[#667076]">{r.description || '—'}</span>
      ),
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
        <button
          type="button"
          onClick={() => openCategory(r)}
          className="cursor-pointer rounded border border-[#D8CCB9] px-2.5 py-1 text-[11px] font-semibold hover:bg-[#F3EDE3] dark:border-white/15"
        >
          Edit
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-[#1C2428] dark:text-[#F4EFE6]">
            Services &amp; Categories
          </h1>
          <p className="mt-1 text-sm text-[#5C666C] dark:text-[#9AAAB6]">
            Configure coordination services, categories, availability, visibility, and archival.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => void load()} className={SECONDARY_BTN_CLASS}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => (tab === 'services' ? openService() : openCategory())}
            disabled={tab === 'services' && (missingSchema || categories.length === 0)}
            className={PRIMARY_BTN_CLASS}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{tab === 'services' ? 'New Service' : 'New Category'}</span>
          </button>
        </div>
      </div>

      {missingSchema ? (
        <SchemaNotice
          message="Categories are live, but public.services is not created yet. Run migration 202612290002 to enable individual service items."
          migrations={['202612290002_catalog_services_packages_providers.sql']}
        />
      ) : null}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('services')}
          className={`cursor-pointer rounded-full border px-4 py-1.5 text-xs font-semibold ${
            tab === 'services'
              ? 'border-[#1C2428] bg-[#1C2428] text-[#FAF7F2] dark:border-[#E7DEC9] dark:bg-[#E7DEC9] dark:text-[#10222E]'
              : 'border-[#DDD2C1] dark:border-white/15'
          }`}
        >
          Services ({services.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('categories')}
          className={`cursor-pointer rounded-full border px-4 py-1.5 text-xs font-semibold ${
            tab === 'categories'
              ? 'border-[#1C2428] bg-[#1C2428] text-[#FAF7F2] dark:border-[#E7DEC9] dark:bg-[#E7DEC9] dark:text-[#10222E]'
              : 'border-[#DDD2C1] dark:border-white/15'
          }`}
        >
          Categories ({categories.length})
        </button>
      </div>

      {tab === 'services' ? (
        <DataTable
          rows={services}
          columns={serviceColumns}
          rowKey={(r) => r.id}
          loading={loading}
          emptyTitle="No services created yet"
          emptyDescription="Add a category first, then create individual coordination services."
        />
      ) : (
        <DataTable
          rows={categories}
          columns={categoryColumns}
          rowKey={(r) => r.id}
          loading={loading}
          emptyTitle="No categories configured"
          emptyDescription="Create categories (Doctors, Hospitals, Pharmacies, Hotels, Diagnostic Labs, Travel / Transport, Other)."
        />
      )}

      <Modal open={svcModal} onClose={() => setSvcModal(false)} title={editSvcId ? 'Edit Service' : 'New Service'}>
        <form onSubmit={(e) => void handleSaveService(e)} className="space-y-4">
          <div>
            <label className={FIELD_LABEL_CLASS}>Category *</label>
            <select required className={FIELD_INPUT_CLASS} value={svcCatId} onChange={(e) => setSvcCatId(e.target.value)}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={FIELD_LABEL_CLASS}>Name *</label>
              <input required className={FIELD_INPUT_CLASS} value={svcName} onChange={(e) => { setSvcName(e.target.value); if (!editSvcId) setSvcSlug(slugify(e.target.value)); }} />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Slug *</label>
              <input required className={FIELD_INPUT_CLASS} value={svcSlug} onChange={(e) => setSvcSlug(e.target.value)} />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Default Agency Fee (USD)</label>
              <input className={FIELD_INPUT_CLASS} value={svcFee} onChange={(e) => setSvcFee(e.target.value)} />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Availability</label>
              <select className={FIELD_INPUT_CLASS} value={svcAvail} onChange={(e) => setSvcAvail(e.target.value as ServiceAvailabilityStatus)}>
                <option value="available">Available</option>
                <option value="limited">Limited</option>
                <option value="paused">Paused</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>
          <div>
            <label className={FIELD_LABEL_CLASS}>Description</label>
            <textarea rows={3} className={FIELD_INPUT_CLASS} value={svcDesc} onChange={(e) => setSvcDesc(e.target.value)} />
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs">
            <input type="checkbox" checked={svcVisible} onChange={(e) => setSvcVisible(e.target.checked)} />
            <span>Visible for client selection</span>
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSvcModal(false)} className={SECONDARY_BTN_CLASS}>Cancel</button>
            <button type="submit" className={PRIMARY_BTN_CLASS}>Save Service</button>
          </div>
        </form>
      </Modal>

      <Modal open={catModal} onClose={() => setCatModal(false)} title={editCatId ? 'Edit Category' : 'New Category'}>
        <form onSubmit={(e) => void handleSaveCategory(e)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={FIELD_LABEL_CLASS}>Name *</label>
              <input required className={FIELD_INPUT_CLASS} value={catName} onChange={(e) => { setCatName(e.target.value); if (!editCatId) setCatSlug(slugify(e.target.value)); }} />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Slug *</label>
              <input required className={FIELD_INPUT_CLASS} value={catSlug} onChange={(e) => setCatSlug(e.target.value)} />
            </div>
          </div>
          <div>
            <label className={FIELD_LABEL_CLASS}>Description</label>
            <textarea rows={2} className={FIELD_INPUT_CLASS} value={catDesc} onChange={(e) => setCatDesc(e.target.value)} />
          </div>
          <div className="flex items-center gap-6">
            <div>
              <label className={FIELD_LABEL_CLASS}>Sort Order</label>
              <input type="number" className={FIELD_INPUT_CLASS} value={catOrder} onChange={(e) => setCatOrder(Number(e.target.value) || 0)} />
            </div>
            <label className="mt-5 inline-flex cursor-pointer items-center gap-2 text-xs">
              <input type="checkbox" checked={catActive} onChange={(e) => setCatActive(e.target.checked)} />
              <span>Active</span>
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCatModal(false)} className={SECONDARY_BTN_CLASS}>Cancel</button>
            <button type="submit" className={PRIMARY_BTN_CLASS}>Save Category</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
