import { supabase } from '@/lib/supabase';
import { parseSupabaseError } from '@/lib/supabaseErrors';
import type {
  CasePriority,
  SupportChannel,
  SupportMessageRow,
  SupportTicketRow,
  SupportTicketStatus,
} from '@/types/database';

export async function listSupportTickets(): Promise<{
  tickets: SupportTicketRow[];
  error: string | null;
  missingSchema: boolean;
}> {
  const { data, error } = await supabase
    .from('support_tickets')
    .select('*')
    .order('last_message_at', { ascending: false });

  if (error) {
    const parsed = parseSupabaseError(error, 'Unable to load support tickets.');
    return {
      tickets: [],
      error: parsed.message,
      missingSchema: parsed.isMissingSchema,
    };
  }
  return {
    tickets: (data ?? []) as SupportTicketRow[],
    error: null,
    missingSchema: false,
  };
}

export async function createSupportTicket(input: {
  requesterName: string;
  requesterEmail: string | null;
  subject: string;
  channel: SupportChannel;
  priority: CasePriority;
  clientProfileId: string | null;
  caseId: string | null;
  assignedStaffId: string | null;
  initialMessage: string;
  senderId: string | null;
}): Promise<SupportTicketRow> {
  const { data, error } = await supabase
    .from('support_tickets')
    .insert({
      requester_name: input.requesterName.trim(),
      requester_email: input.requesterEmail?.trim() || null,
      subject: input.subject.trim(),
      channel: input.channel,
      priority: input.priority,
      status: 'open',
      client_profile_id: input.clientProfileId || null,
      case_id: input.caseId || null,
      assigned_staff_id: input.assignedStaffId || null,
    })
    .select('*')
    .single();
  if (error) throw new Error(parseSupabaseError(error).message);

  const ticket = data as SupportTicketRow;
  if (input.initialMessage.trim()) {
    await supabase.from('support_messages').insert({
      ticket_id: ticket.id,
      sender_type: 'client',
      sender_id: input.senderId,
      visibility: 'public_reply',
      body: input.initialMessage.trim(),
      delivery_channel: input.channel,
      delivery_status: 'logged_internal',
    });
  }
  return ticket;
}

export async function updateSupportTicket(
  ticketId: string,
  changes: Partial<{
    status: SupportTicketStatus;
    priority: CasePriority;
    assigned_staff_id: string | null;
  }>,
): Promise<void> {
  const { error } = await supabase.from('support_tickets').update(changes).eq('id', ticketId);
  if (error) throw new Error(parseSupabaseError(error).message);
}

export async function fetchTicketMessages(ticketId: string): Promise<SupportMessageRow[]> {
  const { data, error } = await supabase
    .from('support_messages')
    .select('*')
    .eq('ticket_id', ticketId)
    .order('created_at', { ascending: true });
  if (error) throw new Error(parseSupabaseError(error).message);
  return (data ?? []) as SupportMessageRow[];
}

export async function postTicketMessage(input: {
  ticketId: string;
  senderId: string | null;
  visibility: 'public_reply' | 'internal_note';
  body: string;
  vendorPortal: boolean;
  deliveryChannel: string;
}): Promise<SupportMessageRow> {
  // Honest delivery state: never claim external email/SMS/WhatsApp was sent without a live provider.
  const deliveryStatus =
    input.visibility === 'internal_note'
      ? 'logged_internal'
      : input.vendorPortal
        ? 'sent'
        : 'queued_no_provider';

  const { data, error } = await supabase
    .from('support_messages')
    .insert({
      ticket_id: input.ticketId,
      sender_type: 'staff',
      sender_id: input.senderId,
      visibility: input.visibility,
      body: input.body.trim(),
      delivery_channel: input.deliveryChannel,
      delivery_status: deliveryStatus,
    })
    .select('*')
    .single();
  if (error) throw new Error(parseSupabaseError(error).message);

  await supabase
    .from('support_tickets')
    .update({ last_message_at: new Date().toISOString() })
    .eq('id', input.ticketId);

  return data as SupportMessageRow;
}
