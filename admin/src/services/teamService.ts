import { supabase } from '@/lib/supabase';
import { parseSupabaseError } from '@/lib/supabaseErrors';
import type { AdminStaffRow, ProfileRow, StaffRole } from '@/types/database';

export type StaffWithWorkload = AdminStaffRow & {
  activeCaseCount: number;
};

export async function listStaff(): Promise<{
  staff: StaffWithWorkload[];
  profiles: ProfileRow[];
  error: string | null;
  missingSchema: boolean;
}> {
  const [staffRes, profilesRes, casesRes] = await Promise.allSettled([
    supabase
      .from('admin_staff')
      .select('*')
      .order('is_super_admin', { ascending: false })
      .order('created_at', { ascending: true }),
    supabase
      .from('profiles')
      .select('id, full_name, phone, country_code, created_at, updated_at')
      .order('full_name', { ascending: true }),
    supabase
      .from('cases')
      .select('assigned_staff_id, status')
      .not('status', 'in', '(followup_completed,cancelled)'),
  ]);

  const profiles =
    profilesRes.status === 'fulfilled' && !profilesRes.value.error
      ? ((profilesRes.value.data ?? []) as ProfileRow[])
      : [];

  if (staffRes.status === 'fulfilled' && staffRes.value.error) {
    const parsed = parseSupabaseError(staffRes.value.error);
    return {
      staff: [],
      profiles,
      error: parsed.message,
      missingSchema: parsed.isMissingSchema,
    };
  }
  if (staffRes.status === 'rejected') {
    const parsed = parseSupabaseError(staffRes.reason);
    return {
      staff: [],
      profiles,
      error: parsed.message,
      missingSchema: parsed.isMissingSchema,
    };
  }

  const profileMap = new Map(profiles.map((p) => [p.id, p]));
  const workload = new Map<string, number>();
  if (casesRes.status === 'fulfilled' && !casesRes.value.error) {
    for (const row of (casesRes.value.data ?? []) as {
      assigned_staff_id: string | null;
    }[]) {
      if (!row.assigned_staff_id) continue;
      workload.set(
        row.assigned_staff_id,
        (workload.get(row.assigned_staff_id) ?? 0) + 1,
      );
    }
  }

  const staff = ((staffRes.value.data ?? []) as AdminStaffRow[]).map((s) => {
    const p = profileMap.get(s.profile_id);
    return {
      ...s,
      profile: p
        ? {
            id: p.id,
            full_name: p.full_name,
            country_code: p.country_code,
            phone: p.phone,
          }
        : null,
      activeCaseCount: workload.get(s.id) ?? 0,
    };
  });

  return { staff, profiles, error: null, missingSchema: false };
}

export async function upsertStaffMember(input: {
  profileId: string;
  jobTitle: string;
  department: string;
  staffRole: StaffRole;
  isActive: boolean;
  maxActiveCases: number;
  permissions: Record<string, boolean>;
  notes: string | null;
}): Promise<AdminStaffRow> {
  const { data, error } = await supabase.rpc('upsert_admin_staff', {
    _profile_id: input.profileId,
    _job_title: input.jobTitle,
    _department: input.department,
    _staff_role: input.staffRole,
    _is_active: input.isActive,
    _max_active_cases: input.maxActiveCases,
    _permissions: input.permissions,
    _notes: input.notes,
  });

  if (error) throw new Error(parseSupabaseError(error).message);
  return data as AdminStaffRow;
}

export async function setStaffActive(
  staffId: string,
  isActive: boolean,
): Promise<void> {
  const { error } = await supabase.rpc('set_admin_staff_active', {
    _staff_id: staffId,
    _is_active: isActive,
  });
  if (error) throw new Error(parseSupabaseError(error).message);
}
