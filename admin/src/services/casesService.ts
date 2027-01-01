import { supabase } from '@/lib/supabase';
import { parseSupabaseError } from '@/lib/supabaseErrors';
import type {
  CaseActivityRow,
  CaseNoteRow,
  CasePriority,
  CaseRow,
  CaseServiceRow,
  CaseStatus,
} from '@/types/database';

export async function listCases(): Promise<{
  cases: CaseRow[];
  error: string | null;
  missingSchema: boolean;
}> {
  const { data, error } = await supabase
    .from('cases')
    .select('*')
    .order('updated_at', { ascending: false });

  if (error) {
    const parsed = parseSupabaseError(error, 'Unable to load cases.');
    return {
      cases: [],
      error: parsed.message,
      missingSchema: parsed.isMissingSchema,
    };
  }
  return {
    cases: (data ?? []) as CaseRow[],
    error: null,
    missingSchema: false,
  };
}

export async function createCase(input: {
  clientProfileId: string;
  packageId: string | null;
  assignedStaffId: string | null;
  title: string;
  summary: string | null;
  priority: CasePriority;
  preferredTravelDates: string | null;
  destinationCity: string;
  nextAction: string | null;
  nextActionDueAt: string | null;
  createdBy: string | null;
}): Promise<CaseRow> {
  const { data, error } = await supabase
    .from('cases')
    .insert({
      client_profile_id: input.clientProfileId,
      package_id: input.packageId,
      assigned_staff_id: input.assignedStaffId,
      title: input.title.trim(),
      summary: input.summary?.trim() || null,
      status: 'new_contacted',
      priority: input.priority,
      preferred_travel_dates: input.preferredTravelDates?.trim() || null,
      destination_city: input.destinationCity.trim() || 'Delhi NCR',
      next_action: input.nextAction?.trim() || null,
      next_action_due_at: input.nextActionDueAt || null,
      created_by: input.createdBy,
    })
    .select('*')
    .single();

  if (error) throw new Error(parseSupabaseError(error).message);

  const created = data as CaseRow;
  await supabase.from('case_activity').insert({
    case_id: created.id,
    actor_id: input.createdBy,
    event_type: 'case_created',
    summary: `Case ${created.case_number} created`,
  });

  await supabase.rpc('log_admin_audit', {
    _action: 'case.created',
    _entity_type: 'case',
    _entity_id: created.id,
    _summary: `Created case ${created.case_number}: ${created.title}`,
    _metadata: { client_profile_id: created.client_profile_id },
    _severity: 'info',
  });

  return created;
}

export async function updateCase(
  caseId: string,
  changes: Partial<{
    title: string;
    summary: string | null;
    priority: CasePriority;
    package_id: string | null;
    assigned_staff_id: string | null;
    next_action: string | null;
    next_action_due_at: string | null;
    preferred_travel_dates: string | null;
    destination_city: string;
  }>,
): Promise<CaseRow> {
  const { data, error } = await supabase
    .from('cases')
    .update(changes)
    .eq('id', caseId)
    .select('*')
    .single();

  if (error) throw new Error(parseSupabaseError(error).message);
  return data as CaseRow;
}

export async function transitionCaseStatus(
  caseId: string,
  newStatus: CaseStatus,
  note?: string,
): Promise<CaseRow> {
  const { data, error } = await supabase.rpc('transition_case_status', {
    _case_id: caseId,
    _new_status: newStatus,
    _note: note?.trim() || null,
  });

  if (error) throw new Error(parseSupabaseError(error).message);
  return data as CaseRow;
}

export async function fetchCaseDetail(caseId: string): Promise<{
  notes: CaseNoteRow[];
  activity: CaseActivityRow[];
  services: CaseServiceRow[];
}> {
  const [notesRes, actRes, svcRes] = await Promise.all([
    supabase
      .from('case_notes')
      .select('*')
      .eq('case_id', caseId)
      .order('created_at', { ascending: false }),
    supabase
      .from('case_activity')
      .select('*')
      .eq('case_id', caseId)
      .order('created_at', { ascending: false }),
    supabase
      .from('case_services')
      .select('*')
      .eq('case_id', caseId)
      .order('created_at', { ascending: false }),
  ]);

  return {
    notes: (notesRes.data ?? []) as CaseNoteRow[],
    activity: (actRes.data ?? []) as CaseActivityRow[],
    services: (svcRes.data ?? []) as CaseServiceRow[],
  };
}

export async function addCaseNote(input: {
  caseId: string;
  authorId: string | null;
  visibility: 'internal' | 'client_visible';
  body: string;
}): Promise<CaseNoteRow> {
  const { data, error } = await supabase
    .from('case_notes')
    .insert({
      case_id: input.caseId,
      author_id: input.authorId,
      visibility: input.visibility,
      body: input.body.trim(),
    })
    .select('*')
    .single();

  if (error) throw new Error(parseSupabaseError(error).message);

  await supabase.from('case_activity').insert({
    case_id: input.caseId,
    actor_id: input.authorId,
    event_type:
      input.visibility === 'internal'
        ? 'internal_note_added'
        : 'client_update_added',
    summary:
      input.visibility === 'internal'
        ? 'Added internal coordinator note'
        : 'Added client-visible update',
  });

  return data as CaseNoteRow;
}

export async function addCaseService(input: {
  caseId: string;
  serviceId: string | null;
  serviceLabel: string;
  notes: string | null;
}): Promise<CaseServiceRow> {
  const { data, error } = await supabase
    .from('case_services')
    .insert({
      case_id: input.caseId,
      service_id: input.serviceId,
      service_label: input.serviceLabel.trim(),
      status: 'requested',
      notes: input.notes?.trim() || null,
    })
    .select('*')
    .single();

  if (error) throw new Error(parseSupabaseError(error).message);
  return data as CaseServiceRow;
}

export async function updateCaseServiceStatus(
  id: string,
  status: string,
): Promise<void> {
  const { error } = await supabase
    .from('case_services')
    .update({ status })
    .eq('id', id);
  if (error) throw new Error(parseSupabaseError(error).message);
}
