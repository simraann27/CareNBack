import { supabase } from '@/lib/supabase';
import { parseSupabaseError } from '@/lib/supabaseErrors';
import type {
  AuditLogRow,
  PlatformSettingRow,
  SecurityEventRow,
} from '@/types/database';

export async function fetchSettingsBundle(): Promise<{
  settings: PlatformSettingRow[];
  auditLogs: AuditLogRow[];
  securityEvents: SecurityEventRow[];
  admins: {
    profile_id: string;
    role: string;
    granted_at: string;
    full_name: string | null;
    country_code: string | null;
  }[];
  missingSchema: boolean;
  error: string | null;
}> {
  const [settingsRes, auditRes, secRes, adminRolesRes] =
    await Promise.allSettled([
      supabase.from('platform_settings').select('*').order('category'),
      supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(80),
      supabase
        .from('security_events')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50),
      supabase
        .from('user_roles')
        .select('profile_id, role, granted_at')
        .eq('role', 'agency_admin'),
    ]);

  const missingSchema =
    (settingsRes.status === 'fulfilled' &&
      Boolean(settingsRes.value.error) &&
      parseSupabaseError(settingsRes.value.error).isMissingSchema) ||
    (auditRes.status === 'fulfilled' &&
      Boolean(auditRes.value.error) &&
      parseSupabaseError(auditRes.value.error).isMissingSchema);

  const settings =
    settingsRes.status === 'fulfilled' && !settingsRes.value.error
      ? ((settingsRes.value.data ?? []) as PlatformSettingRow[])
      : [];
  const auditLogs =
    auditRes.status === 'fulfilled' && !auditRes.value.error
      ? ((auditRes.value.data ?? []) as AuditLogRow[])
      : [];
  const securityEvents =
    secRes.status === 'fulfilled' && !secRes.value.error
      ? ((secRes.value.data ?? []) as SecurityEventRow[])
      : [];

  let admins: {
    profile_id: string;
    role: string;
    granted_at: string;
    full_name: string | null;
    country_code: string | null;
  }[] = [];

  if (adminRolesRes.status === 'fulfilled' && !adminRolesRes.value.error) {
    const roleRows = adminRolesRes.value.data ?? [];
    const ids = roleRows.map((r) => r.profile_id);
    if (ids.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, country_code')
        .in('id', ids);
      const pMap = new Map(
        (profiles ?? []).map((p) => [p.id, p]),
      );
      admins = roleRows.map((r) => ({
        profile_id: r.profile_id,
        role: r.role,
        granted_at: r.granted_at,
        full_name: pMap.get(r.profile_id)?.full_name ?? null,
        country_code: pMap.get(r.profile_id)?.country_code ?? null,
      }));
    }
  }

  return {
    settings,
    auditLogs,
    securityEvents,
    admins,
    missingSchema,
    error: null,
  };
}

export async function savePlatformSetting(
  key: string,
  value: Record<string, unknown>,
  updatedBy: string | null,
): Promise<void> {
  const { error } = await supabase
    .from('platform_settings')
    .update({ value, updated_by: updatedBy })
    .eq('key', key);
  if (error) throw new Error(parseSupabaseError(error).message);

  await supabase.rpc('log_admin_audit', {
    _action: 'settings.updated',
    _entity_type: 'platform_setting',
    _entity_id: key,
    _summary: `Updated platform setting "${key}"`,
    _metadata: { key },
    _severity: key === 'security_policies' ? 'security' : 'info',
  });
}
