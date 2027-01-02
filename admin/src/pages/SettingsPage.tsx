import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import { DataTable, type DataColumn } from '@/components/ui/DataTable';
import {
  FIELD_INPUT_CLASS,
  PRIMARY_BTN_CLASS,
  SchemaNotice,
  SECONDARY_BTN_CLASS,
} from '@/components/ui/SchemaNotice';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuth } from '@/hooks/useAuth';
import { formatDateTime } from '@/lib/format';
import {
  fetchSettingsBundle,
  savePlatformSetting,
} from '@/services/settingsService';
import type {
  AuditLogRow,
  PlatformSettingRow,
  SecurityEventRow,
} from '@/types/database';

type SettingsTab = 'config' | 'admins' | 'audit' | 'security';

export function SettingsPage() {
  const { session } = useAuth();
  const toast = useToast();

  const [tab, setTab] = useState<SettingsTab>('config');
  const [settings, setSettings] = useState<PlatformSettingRow[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [securityEvents, setSecurityEvents] = useState<SecurityEventRow[]>([]);
  const [admins, setAdmins] = useState<
    {
      profile_id: string;
      role: string;
      granted_at: string;
      full_name: string | null;
      country_code: string | null;
    }[]
  >([]);
  const [missingSchema, setMissingSchema] = useState(false);
  const [loading, setLoading] = useState(true);
  const [severityFilter, setSeverityFilter] = useState<'all' | 'info' | 'warning' | 'security'>('all');

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetchSettingsBundle();
    setSettings(res.settings);
    const nextDrafts: Record<string, string> = {};
    for (const s of res.settings) {
      nextDrafts[s.key] = JSON.stringify(s.value, null, 2);
    }
    setDrafts(nextDrafts);
    setAuditLogs(res.auditLogs);
    setSecurityEvents(res.securityEvents);
    setAdmins(res.admins);
    setMissingSchema(res.missingSchema);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSaveSetting(key: string) {
    try {
      const parsed = JSON.parse(drafts[key] ?? '{}') as Record<string, unknown>;
      await savePlatformSetting(key, parsed, session?.user.id ?? null);
      toast.success(`Saved "${key}" setting (audit logged).`);
      await load();
    } catch (err) {
      toast.error(
        err instanceof SyntaxError
          ? 'Invalid JSON configuration.'
          : err instanceof Error
            ? err.message
            : 'Save failed.',
      );
    }
  }

  const filteredLogs = useMemo(
    () =>
      auditLogs.filter(
        (l) => severityFilter === 'all' || l.severity === severityFilter,
      ),
    [auditLogs, severityFilter],
  );

  const auditColumns: DataColumn<AuditLogRow>[] = [
    {
      key: 'action',
      header: 'Action',
      render: (r) => (
        <div>
          <p className="font-medium text-[#1C2428] dark:text-[#F4EFE6]">
            {r.summary}
          </p>
          <p className="font-mono text-[11px] text-[#667076]">
            {r.action} · {r.entity_type}
          </p>
        </div>
      ),
    },
    { key: 'severity', header: 'Severity', render: (r) => <StatusBadge status={r.severity} /> },
    {
      key: 'time',
      header: 'Timestamp',
      sortValue: (r) => r.created_at,
      render: (r) => (
        <span className="tabular-nums text-xs text-[#667076]">
          {formatDateTime(r.created_at)}
        </span>
      ),
    },
  ];

  const securityColumns: DataColumn<SecurityEventRow>[] = [
    {
      key: 'event',
      header: 'Event',
      render: (r) => (
        <div>
          <p className="font-medium">{r.event_type}</p>
          <p className="text-xs text-[#667076]">{r.detail}</p>
        </div>
      ),
    },
    {
      key: 'time',
      header: 'Timestamp',
      sortValue: (r) => r.created_at,
      render: (r) => (
        <span className="tabular-nums text-xs text-[#667076]">
          {formatDateTime(r.created_at)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-[#1C2428] dark:text-[#F4EFE6]">
            Settings &amp; Security
          </h1>
          <p className="mt-1 text-sm text-[#5C666C] dark:text-[#9AAAB6]">
            Workspace configuration, notification preferences, RBAC accounts,
            immutable audit logs, and security events.
          </p>
        </div>
        <button type="button" onClick={() => void load()} className={SECONDARY_BTN_CLASS}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {missingSchema ? (
        <SchemaNotice
          message="platform_settings, audit_logs, and security_events are not yet created. Run migration 202612290001."
          migrations={['202612290001_admin_core_rbac_audit_staff.sql']}
        />
      ) : null}

      <div className="flex flex-wrap gap-2">
        {(
          [
            ['config', 'Configuration'],
            ['admins', `Admin Accounts (${admins.length})`],
            ['audit', `Audit Logs (${auditLogs.length})`],
            ['security', `Security Events (${securityEvents.length})`],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setTab(val)}
            className={`cursor-pointer rounded-full border px-4 py-1.5 text-xs font-semibold ${
              tab === val
                ? 'border-[#1C2428] bg-[#1C2428] text-[#FAF7F2] dark:border-[#E7DEC9] dark:bg-[#E7DEC9] dark:text-[#10222E]'
                : 'border-[#DDD2C1] dark:border-white/15'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'config' ? (
        <div className="space-y-4">
          {settings.length === 0 && !loading ? (
            <div className="rounded-xl border border-dashed border-[#DFD5C5] p-8 text-center text-xs text-[#667076]">
              No platform settings rows found. Apply migration 202612290001 to
              seed default non-secret configuration records.
            </div>
          ) : (
            settings.map((s) => (
              <section
                key={s.key}
                className="rounded-xl border border-[#E5DDD0] bg-[#FDFBF7] p-5 dark:border-white/10 dark:bg-[#111E28]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-mono text-sm font-semibold">{s.key}</h2>
                    {s.description ? (
                      <p className="mt-0.5 text-xs text-[#667076]">
                        {s.description}
                      </p>
                    ) : null}
                  </div>
                  <StatusBadge status="neutral" label={s.category} />
                </div>
                <textarea
                  rows={6}
                  className={`${FIELD_INPUT_CLASS} font-mono text-xs`}
                  value={drafts[s.key] ?? ''}
                  onChange={(e) =>
                    setDrafts((prev) => ({ ...prev, [s.key]: e.target.value }))
                  }
                />
                <div className="mt-3 flex items-center justify-between">
                  <span className="tabular-nums text-[11px] text-[#7A848A]">
                    Updated {formatDateTime(s.updated_at)}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleSaveSetting(s.key)}
                    className={PRIMARY_BTN_CLASS}
                  >
                    Save Setting
                  </button>
                </div>
              </section>
            ))
          )}
        </div>
      ) : tab === 'admins' ? (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-[#E2D8C8] bg-[#FAF7F2] p-4 text-xs leading-relaxed text-[#4E585E] dark:border-white/10 dark:bg-[#0D171F] dark:text-[#9AAAB6]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2E6B5E]" aria-hidden="true" />
            <span>
              Global session revocation and Auth user creation/banning require a
              server-side Supabase Edge Function using the service-role key
              (never exposed in browser code). Super Admin promotion is enforced
              by <code>private.is_super_admin()</code> in PostgreSQL.
            </span>
          </div>
          <div className="overflow-hidden rounded-xl border border-[#E5DDD0] bg-[#FDFBF7] dark:border-white/10 dark:bg-[#111E28]">
            <ul className="divide-y divide-[#EFE7DA] dark:divide-white/8">
              {admins.map((a) => (
                <li key={a.profile_id} className="flex items-center justify-between gap-4 px-5 py-3.5 text-xs">
                  <div>
                    <p className="font-medium text-[#1C2428] dark:text-[#F4EFE6]">
                      {a.full_name || 'Administrator'}
                    </p>
                    <p className="font-mono text-[11px] text-[#7A848A]">
                      {a.profile_id}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status="accent" label={a.role} />
                    <span className="tabular-nums text-[#667076]">
                      {formatDateTime(a.granted_at)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : tab === 'audit' ? (
        <div className="space-y-4">
          <select
            value={severityFilter}
            onChange={(e) =>
              setSeverityFilter(
                e.target.value as 'all' | 'info' | 'warning' | 'security',
              )
            }
            className="h-9 rounded-lg border border-[#E2D8C8] bg-[#FDFBF7] px-3 text-xs dark:border-white/12 dark:bg-[#111E28]"
          >
            <option value="all">All severities</option>
            <option value="info">Info</option>
            <option value="warning">Warning</option>
            <option value="security">Security</option>
          </select>
          <DataTable
            rows={filteredLogs}
            columns={auditColumns}
            rowKey={(r) => r.id}
            loading={loading}
            emptyTitle="No audit events yet"
            emptyDescription="Sensitive admin actions append immutable records here."
          />
        </div>
      ) : (
        <DataTable
          rows={securityEvents}
          columns={securityColumns}
          rowKey={(r) => r.id}
          loading={loading}
          emptyTitle="No security events yet"
          emptyDescription="Account status changes and security actions log here."
        />
      )}
    </div>
  );
}
