import { InquiryQueue, InquiryContact } from './InquiryQueue';
import { Link } from 'react-router-dom';
import { useRef } from 'react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Plus, RefreshCw, Search } from 'lucide-react';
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
import { useAuth } from '@/hooks/useAuth';
import { formatDate, formatDateTime } from '@/lib/format';
import {
  addCaseNote,
  addCaseService,
  createCase,
  fetchCaseDetail,
  listCases,
  transitionCaseStatus,
  updateCase,
  updateCaseServiceStatus,
} from '@/services/casesService';
import { listServices, listPackages } from '@/services/catalogService';
import { listClients, type ClientSummary } from '@/services/clientsService';
import { listStaff, type StaffWithWorkload } from '@/services/teamService';
import {
  CASE_STATUS_LABEL,
  CASE_STATUS_OPTIONS,
  type CaseActivityRow,
  type CaseNoteRow,
  type CasePriority,
  type CaseRow,
  type CaseServiceRow,
  type CaseStatus,
  type PackageRow,
  type ServiceRow,
} from '@/types/database';

export function CasesPage() {
  const { session } = useAuth();
  const toast = useToast();

  const [cases, setCases] = useState<CaseRow[]>([]);
  const [clients, setClients] = useState<ClientSummary[]>([]);
  const [staff, setStaff] = useState<StaffWithWorkload[]>([]);
  const [packages, setPackages] = useState<PackageRow[]>([]);
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [missingSchema, setMissingSchema] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CaseStatus>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | CasePriority>('all');

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formClientId, setFormClientId] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formSummary, setFormSummary] = useState('');
  const [formPriority, setFormPriority] = useState<CasePriority>('normal');
  const [formPackageId, setFormPackageId] = useState('');
  const [formStaffId, setFormStaffId] = useState('');
  const [formTravelDates, setFormTravelDates] = useState('');
  const [formNextAction, setFormNextAction] = useState('');
  const [formDueAt, setFormDueAt] = useState('');

  const [selected, setSelected] = useState<CaseRow | null>(null);
  const [notes, setNotes] = useState<CaseNoteRow[]>([]);
  const [activity, setActivity] = useState<CaseActivityRow[]>([]);
  const [caseServices, setCaseServices] = useState<CaseServiceRow[]>([]);
  const [statusNote, setStatusNote] = useState('');
  const [newStatus, setNewStatus] = useState<CaseStatus>('new_contacted');
  const [noteBody, setNoteBody] = useState('');
  const [noteVisibility, setNoteVisibility] = useState<'internal' | 'client_visible'>('internal');
  const [newSvcId, setNewSvcId] = useState('');
  const [newSvcLabel, setNewSvcLabel] = useState('');
  const [busyDetail, setBusyDetail] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [cRes, cliRes, stRes, pkgRes, svcRes] = await Promise.all([
      listCases(),
      listClients(),
      listStaff(),
      listPackages(),
      listServices(),
    ]);
    setCases(cRes.cases);
    setMissingSchema(cRes.missingSchema);
    setError(cRes.error);
    setClients(cliRes.clients);
    setStaff(
      stRes.staff.filter(
        (s) => s.is_active && ['agency_admin', 'super_admin', 'coordinator'].includes(s.staff_role),
      ),
    );
    setPackages(pkgRes.packages);
    setServices(svcRes.services.filter((s) => !s.is_archived));
    setLoading(false);
    return cRes.cases;
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const clientMap = useMemo(
    () => new Map(clients.map((c) => [c.id, c.full_name || c.id.slice(0, 8)])),
    [clients],
  );
  const staffMap = useMemo(
    () => new Map(staff.map((s) => [s.id, s.profile?.full_name || s.job_title])),
    [staff],
  );

  const activeCase = useRef<string | null>(null);
  async function openCase(c: CaseRow) {
    activeCase.current = c.id;
    setNotes([]);
    setActivity([]);
    setCaseServices([]);
    setNoteBody('');
    setNoteVisibility('internal');
    setSelected(c);
    setNewStatus(c.status);
    setStatusNote('');
    const detail = await fetchCaseDetail(c.id);
    if (activeCase.current !== c.id) return;
    setNotes(detail.notes);
    setActivity(detail.activity);
    setCaseServices(detail.services);
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!formClientId || !formTitle.trim()) {
      toast.error('Client and case title are required.');
      return;
    }
    setCreating(true);
    try {
      await createCase({
        clientProfileId: formClientId,
        packageId: formPackageId || null,
        assignedStaffId: formStaffId || null,
        title: formTitle,
        summary: formSummary || null,
        priority: formPriority,
        preferredTravelDates: formTravelDates || null,
        destinationCity: 'Delhi NCR',
        nextAction: formNextAction || null,
        nextActionDueAt: formDueAt || null,
        createdBy: session?.user.id ?? null,
      });
      toast.success('Case created.');
      setCreateOpen(false);
      setFormTitle('');
      setFormSummary('');
      setFormTravelDates('');
      setFormNextAction('');
      setFormDueAt('');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to create case.');
    } finally {
      setCreating(false);
    }
  }

  async function handleTransitionStatus() {
    if (!selected) return;
    setBusyDetail(true);
    try {
      const updated = await transitionCaseStatus(selected.id, newStatus, statusNote);
      setSelected(updated);
      setStatusNote('');
      toast.success(`Case moved to ${CASE_STATUS_LABEL[newStatus]}.`);
      const detail = await fetchCaseDetail(selected.id);
      setActivity(detail.activity);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setBusyDetail(false);
    }
  }

  async function handleAssignStaff(staffId: string) {
    if (!selected) return;
    try {
      const updated = await updateCase(selected.id, {
        assigned_staff_id: staffId || null,
      });
      setSelected(updated);
      toast.success('Coordinator updated.');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Assignment failed.');
    }
  }

  async function handleAddNote(e: FormEvent) {
    e.preventDefault();
    if (!selected || !noteBody.trim()) return;
    setBusyDetail(true);
    try {
      await addCaseNote({
        caseId: selected.id,
        authorId: session?.user.id ?? null,
        visibility: noteVisibility,
        body: noteBody,
      });
      setNoteBody('');
      toast.success(
        noteVisibility === 'internal' ? 'Internal note logged.' : 'Client-visible update saved.',
      );
      const detail = await fetchCaseDetail(selected.id);
      setNotes(detail.notes);
      setActivity(detail.activity);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save note.');
    } finally {
      setBusyDetail(false);
    }
  }

  async function handleAddService(e: FormEvent) {
    e.preventDefault();
    if (!selected) return;
    const svc = services.find((s) => s.id === newSvcId);
    const label = newSvcLabel.trim() || svc?.name || '';
    if (!label) return;
    try {
      await addCaseService({
        caseId: selected.id,
        serviceId: svc?.id ?? null,
        serviceLabel: label,
        notes: null,
      });
      setNewSvcId('');
      setNewSvcLabel('');
      const detail = await fetchCaseDetail(selected.id);
      setCaseServices(detail.services);
      toast.success('Requested service added.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to add service.');
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cases.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && c.priority !== priorityFilter) return false;
      if (!q) return true;
      return (
        c.case_number.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        (clientMap.get(c.client_profile_id) ?? '').toLowerCase().includes(q)
      );
    });
  }, [cases, search, statusFilter, priorityFilter, clientMap]);

  const columns: DataColumn<CaseRow>[] = [
    {
      key: 'number',
      header: 'Case',
      sortValue: (r) => r.case_number,
      render: (r) => (
        <div>
          <p className="font-mono text-xs font-semibold text-[#B35C43] dark:text-[#DC8A72]">
            {r.case_number}
          </p>
          <p className="font-medium text-[#1C2428] dark:text-[#F4EFE6]">{r.title}</p>
        </div>
      ),
    },
    {
      key: 'client',
      header: 'Client',
      sortValue: (r) => clientMap.get(r.client_profile_id) ?? '',
      render: (r) => clientMap.get(r.client_profile_id) ?? '—',
    },
    {
      key: 'coordinator',
      header: 'Coordinator',
      render: (r) =>
        r.assigned_staff_id ? (staffMap.get(r.assigned_staff_id) ?? '—') : 'Unassigned',
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (r) => r.status,
      render: (r) => <StatusBadge status={r.status} label={CASE_STATUS_LABEL[r.status]} />,
    },
    {
      key: 'priority',
      header: 'Priority',
      sortValue: (r) => r.priority,
      render: (r) => <StatusBadge status={r.priority} />,
    },
    {
      key: 'due',
      header: 'Next Deadline',
      sortValue: (r) => r.next_action_due_at ?? '',
      render: (r) => (
        <span className="tabular-nums text-xs text-[#667076] dark:text-[#96A5B0]">
          {formatDate(r.next_action_due_at)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-[#1C2428] dark:text-[#F4EFE6]">
            Case Management
          </h1>
          <p className="mt-1 text-sm text-[#5C666C] dark:text-[#9AAAB6]">
            Coordinate patient journeys, assign staff, separate internal notes from client updates,
            and track deadlines.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => void load()} className={SECONDARY_BTN_CLASS}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            disabled={missingSchema}
            onClick={() => setCreateOpen(true)}
            className={PRIMARY_BTN_CLASS}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New Case</span>
          </button>
        </div>
      </div>

      <InquiryQueue
        staff={staff}
        onChange={async (id) => {
          const rows = await load();
          const item = rows.find((c) => c.id === id);
          if (item) await openCase(item);
        }}
      />
      {missingSchema ? (
        <SchemaNotice
          message="Case tables are not yet created in Supabase. Apply the database migrations to enable creating and tracking client cases."
          migrations={[
            '202612290001_admin_core_rbac_audit_staff.sql',
            '202612290002_catalog_services_packages_providers.sql',
            '202612290003_cases_quotes_bookings_payments_support.sql',
          ]}
        />
      ) : error ? (
        <p
          role="alert"
          className="rounded-xl border border-[#B84A39]/30 bg-[#F9EAE6] px-4 py-3 text-sm text-[#7D2C20]"
        >
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-56 max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A848A]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search case number, title, or client…"
            className="h-10 w-full rounded-lg border border-[#E2D8C8] bg-[#FDFBF7] pl-9 pr-3 text-[13px] dark:border-white/12 dark:bg-[#111E28] dark:text-[#F4EFE6]"
          />
        </div>
        <select
          aria-label="Filter by case status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | CaseStatus)}
          className="h-10 rounded-lg border border-[#E2D8C8] bg-[#FDFBF7] px-3 text-[13px] dark:border-white/12 dark:bg-[#111E28] dark:text-[#F4EFE6]"
        >
          <option value="all">All 8 statuses</option>
          {CASE_STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by priority"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value as 'all' | CasePriority)}
          className="h-10 rounded-lg border border-[#E2D8C8] bg-[#FDFBF7] px-3 text-[13px] dark:border-white/12 dark:bg-[#111E28] dark:text-[#F4EFE6]"
        >
          <option value="all">All priorities</option>
          <option value="low">Low</option>
          <option value="normal">Normal</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
      </div>

      <DataTable
        rows={filtered}
        columns={columns}
        rowKey={(r) => r.id}
        loading={loading}
        onRowClick={(r) => void openCase(r)}
        emptyTitle="No cases yet"
        emptyDescription="Create a new case linked to a registered client to begin coordination."
      />

      {/* Create Case Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Client Case"
        subtitle="Creates a case in New / Contacted status and logs activity."
        size="md"
      >
        <form onSubmit={(e) => void handleCreate(e)} className="space-y-4">
          <div>
            <label htmlFor="case-client" className={FIELD_LABEL_CLASS}>
              Client *
            </label>
            <select
              id="case-client"
              required
              value={formClientId}
              onChange={(e) => setFormClientId(e.target.value)}
              className={FIELD_INPUT_CLASS}
            >
              <option value="">Select client…</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name || c.id.slice(0, 8)} {c.country_code ? `(${c.country_code})` : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="case-title" className={FIELD_LABEL_CLASS}>
              Case Title *
            </label>
            <input
              id="case-title"
              required
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="e.g., Orthopedic Consultation & Recovery Stay"
              className={FIELD_INPUT_CLASS}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="case-priority" className={FIELD_LABEL_CLASS}>
                Priority
              </label>
              <select
                id="case-priority"
                value={formPriority}
                onChange={(e) => setFormPriority(e.target.value as CasePriority)}
                className={FIELD_INPUT_CLASS}
              >
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label htmlFor="case-staff" className={FIELD_LABEL_CLASS}>
                Assigned Coordinator
              </label>
              <select
                id="case-staff"
                value={formStaffId}
                onChange={(e) => setFormStaffId(e.target.value)}
                className={FIELD_INPUT_CLASS}
              >
                <option value="">Unassigned</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.profile?.full_name || s.job_title} ({s.activeCaseCount}/{s.max_active_cases})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="case-pkg" className={FIELD_LABEL_CLASS}>
                Package (Optional)
              </label>
              <select
                id="case-pkg"
                value={formPackageId}
                onChange={(e) => setFormPackageId(e.target.value)}
                className={FIELD_INPUT_CLASS}
              >
                <option value="">None / Custom</option>
                {packages
                  .filter((p) => p.is_active)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label htmlFor="case-dates" className={FIELD_LABEL_CLASS}>
                Preferred Travel Dates
              </label>
              <input
                id="case-dates"
                value={formTravelDates}
                onChange={(e) => setFormTravelDates(e.target.value)}
                placeholder="e.g., Feb 2027"
                className={FIELD_INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="case-next" className={FIELD_LABEL_CLASS}>
                Next Action
              </label>
              <input
                id="case-next"
                value={formNextAction}
                onChange={(e) => setFormNextAction(e.target.value)}
                placeholder="e.g., Schedule intake call"
                className={FIELD_INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="case-due" className={FIELD_LABEL_CLASS}>
                Action Deadline
              </label>
              <input
                id="case-due"
                type="date"
                value={formDueAt}
                onChange={(e) => setFormDueAt(e.target.value)}
                className={FIELD_INPUT_CLASS}
              />
            </div>
          </div>
          <div>
            <label htmlFor="case-summary" className={FIELD_LABEL_CLASS}>
              Summary (Non-clinical overview)
            </label>
            <textarea
              id="case-summary"
              rows={3}
              value={formSummary}
              onChange={(e) => setFormSummary(e.target.value)}
              className={FIELD_INPUT_CLASS}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className={SECONDARY_BTN_CLASS}
            >
              Cancel
            </button>
            <button type="submit" disabled={creating} className={PRIMARY_BTN_CLASS}>
              {creating ? 'Creating…' : 'Create Case'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Case Detail Drawer */}
      <Modal
        open={Boolean(selected)}
        onClose={() => {
          if (!busyDetail) {
            activeCase.current = null;
            setSelected(null);
          }
        }}
        variant="drawer"
        size="xl"
        title={selected ? `${selected.case_number} · ${selected.title}` : 'Case'}
        subtitle={
          selected
            ? `Client: ${clientMap.get(selected.client_profile_id) ?? '—'} · ${selected.destination_city}`
            : undefined
        }
      >
        {selected ? (
          <div className="space-y-6">
            <InquiryContact key={selected.id} caseId={selected.id} />
            {!['on_hold', 'followup_completed', 'cancelled'].includes(selected.status) && (
              <Link className={PRIMARY_BTN_CLASS} to={'/bookings?case=' + selected.id}>
                Book vendor
              </Link>
            )}
            <div className="grid gap-4 rounded-xl border border-[#EFE7DA] bg-[#FAF7F2] p-4 sm:grid-cols-2 dark:border-white/10 dark:bg-[#0D171F]">
              <div>
                <label className={FIELD_LABEL_CLASS}>Coordinator</label>
                <select
                  value={selected.assigned_staff_id ?? ''}
                  onChange={(e) => void handleAssignStaff(e.target.value)}
                  className={FIELD_INPUT_CLASS}
                >
                  <option value="">Unassigned</option>
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.profile?.full_name || s.job_title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={FIELD_LABEL_CLASS}>Pipeline Status</label>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  <select
                    aria-label="Pipeline status"
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as CaseStatus)}
                    className="h-9.5 flex-1 rounded-lg border border-[#DDD2C1] bg-[#FDFBF7] px-2.5 text-xs dark:border-white/14 dark:bg-[#111E28]"
                  >
                    {CASE_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={busyDetail || newStatus === selected.status}
                    onClick={() => void handleTransitionStatus()}
                    className={PRIMARY_BTN_CLASS}
                  >
                    Update
                  </button>
                </div>
              </div>
              <div className="sm:col-span-2">
                <input
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Optional transition note for activity log…"
                  className="h-9 w-full rounded-lg border border-[#DDD2C1] bg-[#FDFBF7] px-3 text-xs dark:border-white/14 dark:bg-[#111E28]"
                />
              </div>
            </div>

            {/* Requested Services */}
            <section className="rounded-xl border border-[#EFE7DA] p-4 dark:border-white/10">
              <h3 className="font-serif text-xl font-medium">Requested Services</h3>
              <form
                onSubmit={(e) => void handleAddService(e)}
                className="mt-3 flex flex-wrap gap-2"
              >
                <select
                  value={newSvcId}
                  onChange={(e) => setNewSvcId(e.target.value)}
                  className="h-9 rounded-lg border border-[#DDD2C1] bg-[#FAF7F2] px-2.5 text-xs dark:border-white/14 dark:bg-[#0D171F]"
                >
                  <option value="">Pick catalog service…</option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <input
                  value={newSvcLabel}
                  onChange={(e) => setNewSvcLabel(e.target.value)}
                  placeholder="Or custom service label"
                  className="h-9 flex-1 min-w-44 rounded-lg border border-[#DDD2C1] bg-[#FAF7F2] px-3 text-xs dark:border-white/14 dark:bg-[#0D171F]"
                />
                <button type="submit" className={SECONDARY_BTN_CLASS}>
                  Add
                </button>
              </form>
              {caseServices.length === 0 ? (
                <p className="mt-3 text-xs text-[#667076]">No services attached to this case.</p>
              ) : (
                <ul className="mt-3 divide-y divide-[#EFE7DA] dark:divide-white/8">
                  {caseServices.map((s) => (
                    <li
                      key={s.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-2 text-xs"
                    >
                      <span className="font-medium">{s.service_label}</span>
                      <select
                        value={s.status}
                        onChange={(e) =>
                          void updateCaseServiceStatus(s.id, e.target.value).then(async () => {
                            const d = await fetchCaseDetail(selected.id);
                            setCaseServices(d.services);
                          })
                        }
                        className="rounded border border-[#DDD2C1] bg-[#FAF7F2] px-2 py-1 text-[11px] dark:border-white/14 dark:bg-[#0D171F]"
                      >
                        <option value="requested">Requested</option>
                        <option value="coordinating">Coordinating</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Internal Notes vs Client-Visible Updates */}
            <section className="rounded-xl border border-[#EFE7DA] p-4 dark:border-white/10">
              <h3 className="font-serif text-xl font-medium">Notes &amp; Client Updates</h3>
              <form onSubmit={(e) => void handleAddNote(e)} className="mt-3 space-y-2.5">
                <div className="flex gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setNoteVisibility('internal')}
                    className={`cursor-pointer rounded-full border px-3 py-1 font-semibold ${
                      noteVisibility === 'internal'
                        ? 'border-[#1C2428] bg-[#1C2428] text-[#FAF7F2] dark:border-[#E7DEC9] dark:bg-[#E7DEC9] dark:text-[#10222E]'
                        : 'border-[#DDD2C1] text-[#5C666C] dark:border-white/15 dark:text-[#96A5B0]'
                    }`}
                  >
                    Internal Note (Staff Only)
                  </button>
                  <button
                    type="button"
                    onClick={() => setNoteVisibility('client_visible')}
                    className={`cursor-pointer rounded-full border px-3 py-1 font-semibold ${
                      noteVisibility === 'client_visible'
                        ? 'border-[#2E6B5E] bg-[#2E6B5E] text-[#FAF7F2]'
                        : 'border-[#DDD2C1] text-[#5C666C] dark:border-white/15 dark:text-[#96A5B0]'
                    }`}
                  >
                    Client-Visible Update
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  placeholder={
                    noteVisibility === 'internal'
                      ? 'Private staff coordination note (hidden from client via RLS)…'
                      : 'Update visible to this client under RLS…'
                  }
                  className={FIELD_INPUT_CLASS}
                />
                <button
                  type="submit"
                  disabled={busyDetail || !noteBody.trim()}
                  className={PRIMARY_BTN_CLASS}
                >
                  Save {noteVisibility === 'internal' ? 'Internal Note' : 'Update'}
                </button>
              </form>

              <ul className="mt-4 space-y-2.5">
                {notes.map((n) => (
                  <li
                    key={n.id}
                    className={`rounded-lg border p-3 text-xs ${
                      n.visibility === 'internal'
                        ? 'border-[#9A6024]/25 bg-[#FBF3E6]/70 dark:border-[#E0B174]/25 dark:bg-[#271F14]/60'
                        : 'border-[#2E6B5E]/25 bg-[#EDF5F2]/70 dark:border-[#6BC4B3]/25 dark:bg-[#132B26]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge
                        status={n.visibility === 'internal' ? 'warning' : 'success'}
                        label={n.visibility === 'internal' ? 'Internal only' : 'Client visible'}
                      />
                      <span className="tabular-nums text-[11px] text-[#667076]">
                        {formatDateTime(n.created_at)}
                      </span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap leading-relaxed text-[#1C2428] dark:text-[#F4EFE6]">
                      {n.body}
                    </p>
                  </li>
                ))}
              </ul>
            </section>

            {/* Activity Timeline */}
            <section className="rounded-xl border border-[#EFE7DA] p-4 dark:border-white/10">
              <h3 className="font-serif text-xl font-medium">Case Activity Log</h3>
              <ul className="mt-3 divide-y divide-[#EFE7DA] dark:divide-white/8">
                {activity.length === 0 ? (
                  <p className="text-xs text-[#667076]">No events logged yet.</p>
                ) : (
                  activity.map((a) => (
                    <li key={a.id} className="flex items-start justify-between gap-3 py-2 text-xs">
                      <span>{a.summary}</span>
                      <span className="tabular-nums shrink-0 text-[11px] text-[#7A848A]">
                        {formatDateTime(a.created_at)}
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </section>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
