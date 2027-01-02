import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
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
  listStaff,
  setStaffActive,
  upsertStaffMember,
  type StaffWithWorkload,
} from '@/services/teamService';
import {
  STAFF_ROLE_LABEL,
  type ProfileRow,
  type StaffRole,
} from '@/types/database';

const PERMISSION_KEYS = [
  ['manage_cases', 'Manage assigned cases'],
  ['manage_providers', 'Review & manage providers'],
  ['manage_catalog', 'Edit services & packages'],
  ['manage_quotes', 'Create quotes & invoices'],
  ['manage_payments', 'Record verified payments & refunds'],
  ['view_client_documents', 'Generate signed URLs for client docs'],
] as const;

export function ConciergeTeamPage() {
  const toast = useToast();
  const [staff, setStaff] = useState<StaffWithWorkload[]>([]);
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [missingSchema, setMissingSchema] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [profileId, setProfileId] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [department, setDepartment] = useState('Operations');
  const [staffRole, setStaffRole] = useState<StaffRole>('coordinator');
  const [maxCases, setMaxCases] = useState(15);
  const [permissions, setPermissions] = useState<Record<string, boolean>>({});
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await listStaff();
    setStaff(res.staff);
    setProfiles(res.profiles);
    setMissingSchema(res.missingSchema);
    setError(res.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function openEdit(s?: StaffWithWorkload) {
    if (s) {
      setProfileId(s.profile_id);
      setJobTitle(s.job_title);
      setDepartment(s.department);
      setStaffRole(s.staff_role);
      setMaxCases(s.max_active_cases);
      setPermissions(s.permissions ?? {});
      setNotes(s.notes ?? '');
    } else {
      setProfileId('');
      setJobTitle('');
      setDepartment('Operations');
      setStaffRole('coordinator');
      setMaxCases(15);
      setPermissions({ manage_cases: true });
      setNotes('');
    }
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!profileId || !jobTitle.trim()) {
      toast.error('Select a profile and enter a job title.');
      return;
    }
    setSaving(true);
    try {
      await upsertStaffMember({
        profileId,
        jobTitle,
        department,
        staffRole,
        isActive: true,
        maxActiveCases: maxCases,
        permissions,
        notes: notes || null,
      });
      toast.success('Staff member saved.');
      setModalOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(s: StaffWithWorkload) {
    try {
      await setStaffActive(s.id, !s.is_active);
      toast.success(s.is_active ? 'Staff deactivated.' : 'Staff activated.');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed.');
    }
  }

  const columns: DataColumn<StaffWithWorkload>[] = [
    {
      key: 'name',
      header: 'Staff Member',
      sortValue: (r) => r.profile?.full_name ?? r.job_title,
      render: (r) => (
        <div>
          <p className="font-medium text-[#1C2428] dark:text-[#F4EFE6]">
            {r.profile?.full_name || 'Staff profile'}
          </p>
          <p className="text-[11px] text-[#667076]">
            {r.job_title} · {r.department}
          </p>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (r) => (
        <StatusBadge
          status={r.is_super_admin ? 'accent' : r.staff_role === 'agency_admin' ? 'info' : 'neutral'}
          label={STAFF_ROLE_LABEL[r.staff_role]}
        />
      ),
    },
    {
      key: 'workload',
      header: 'Active Cases',
      sortValue: (r) => r.activeCaseCount,
      render: (r) => (
        <span className="tabular-nums text-xs">
          {r.activeCaseCount} / {r.max_active_cases}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <StatusBadge status={r.is_active ? 'active' : 'inactive'} />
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
              openEdit(r);
            }}
            className="cursor-pointer rounded border border-[#D8CCB9] px-2.5 py-1 text-[11px] font-semibold hover:bg-[#F3EDE3] dark:border-white/15"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void handleToggleActive(r);
            }}
            className="cursor-pointer rounded border border-[#D8CCB9] px-2.5 py-1 text-[11px] font-semibold hover:bg-[#F3EDE3] dark:border-white/15"
          >
            {r.is_active ? 'Deactivate' : 'Activate'}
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
            Concierge Team
          </h1>
          <p className="mt-1 text-sm text-[#5C666C] dark:text-[#9AAAB6]">
            Manage coordinators, permissions, active status, and live case
            workload. Only a Super Admin can grant privileged admin roles.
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
            onClick={() => openEdit()}
            className={PRIMARY_BTN_CLASS}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Staff Member</span>
          </button>
        </div>
      </div>

      {missingSchema ? (
        <SchemaNotice
          message="admin_staff table is not yet created. Run migration 202612290001 to enable Concierge Team management."
          migrations={['202612290001_admin_core_rbac_audit_staff.sql']}
        />
      ) : error ? (
        <p role="alert" className="rounded-xl border border-[#B84A39]/30 bg-[#F9EAE6] px-4 py-3 text-sm text-[#7D2C20]">
          {error}
        </p>
      ) : null}

      <DataTable
        rows={staff}
        columns={columns}
        rowKey={(r) => r.id}
        loading={loading}
        emptyTitle="No staff records yet"
        emptyDescription="Add existing verified Auth profiles as coordinators, support, or finance staff."
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Save Staff Member"
        subtitle="Ordinary Agency Admins can manage coordinator, support, and finance roles only."
        size="md"
      >
        <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
          <div>
            <label className={FIELD_LABEL_CLASS}>Existing Account Profile *</label>
            <select
              required
              value={profileId}
              onChange={(e) => setProfileId(e.target.value)}
              className={FIELD_INPUT_CLASS}
            >
              <option value="">Select profile…</option>
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name || p.id.slice(0, 8)} {p.country_code ? `(${p.country_code})` : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={FIELD_LABEL_CLASS}>Job Title *</label>
              <input required className={FIELD_INPUT_CLASS} value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Department</label>
              <input className={FIELD_INPUT_CLASS} value={department} onChange={(e) => setDepartment(e.target.value)} />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Role Tier</label>
              <select
                value={staffRole}
                onChange={(e) => setStaffRole(e.target.value as StaffRole)}
                className={FIELD_INPUT_CLASS}
              >
                <option value="coordinator">Concierge Coordinator</option>
                <option value="support">Support Specialist</option>
                <option value="finance">Finance Officer</option>
                <option value="agency_admin">Agency Admin (Super Admin required)</option>
                <option value="super_admin">Super Admin (Super Admin required)</option>
              </select>
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Max Active Cases</label>
              <input
                type="number"
                min={0}
                max={500}
                className={FIELD_INPUT_CLASS}
                value={maxCases}
                onChange={(e) => setMaxCases(Number(e.target.value) || 0)}
              />
            </div>
          </div>

          <div>
            <p className={FIELD_LABEL_CLASS}>Scoped Permissions</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {PERMISSION_KEYS.map(([key, label]) => (
                <label key={key} className="inline-flex cursor-pointer items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={Boolean(permissions[key])}
                    onChange={(e) =>
                      setPermissions((prev) => ({
                        ...prev,
                        [key]: e.target.checked,
                      }))
                    }
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className={FIELD_LABEL_CLASS}>Internal Notes</label>
            <textarea rows={2} className={FIELD_INPUT_CLASS} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className={SECONDARY_BTN_CLASS}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={PRIMARY_BTN_CLASS}>
              {saving ? 'Saving…' : 'Save Staff'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
