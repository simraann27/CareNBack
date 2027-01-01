import { supabase } from '@/lib/supabase';
import { parseSupabaseError } from '@/lib/supabaseErrors';
import type { BookingRow, BookingStatus, BookingType } from '@/types/database';

export type BookingProvider = { id: string; business_name: string; types: BookingType[] };
export async function bookingProviders() {
  const { data, error } = await supabase.rpc('booking_providers');
  return {
    providers: (data ?? []) as BookingProvider[],
    error: error ? 'Could not load eligible providers. Refresh and try again.' : null,
  };
}

export async function listBookings(): Promise<{
  bookings: BookingRow[];
  error: string | null;
  missingSchema: boolean;
}> {
  const { data, error } = await supabase
    .from('bookings')
    .select('*,response:provider_booking_responses(decision,note,responded_at)')
    .order('scheduled_start', { ascending: true, nullsFirst: false });

  if (error) {
    const parsed = parseSupabaseError(error, 'Unable to load bookings.');
    return {
      bookings: [],
      error: parsed.message,
      missingSchema: parsed.isMissingSchema,
    };
  }
  return {
    bookings: (data ?? []) as BookingRow[],
    error: null,
    missingSchema: false,
  };
}

export type BookingInput = {
  id?: string;
  version?: string;
  caseId: string;
  providerProfileId: string | null;
  bookingType: BookingType;
  title: string;
  status: BookingStatus;
  scheduledStart: string | null;
  scheduledEnd: string | null;
  timezone: string;
  address: string | null;
  contactName: string | null;
  contactPhone: string | null;
  confirmationReference: string | null;
  changeNotes: string | null;
  cancellationReason: string | null;
};

export async function saveBooking(input: BookingInput): Promise<BookingRow> {
  const ref = input.confirmationReference?.trim() || null;
  if (input.status === 'confirmed' && !ref) {
    throw new Error(
      'A real confirmation reference is required before marking a booking confirmed.',
    );
  }

  const payload = {
    case_id: input.caseId,
    provider_profile_id: input.providerProfileId || null,
    booking_type: input.bookingType,
    title: input.title.trim(),
    status: input.status,
    scheduled_start: input.scheduledStart || null,
    scheduled_end: input.scheduledEnd || null,
    timezone: input.timezone.trim() || 'Asia/Kolkata',
    address: input.address?.trim() || null,
    contact_name: input.contactName?.trim() || null,
    contact_phone: input.contactPhone?.trim() || null,
    confirmation_reference: ref,
    ...(input.status === 'completed'
      ? {}
      : { confirmed_at: input.status === 'confirmed' ? new Date().toISOString() : null }),
    change_notes: input.changeNotes?.trim() || null,
    cancellation_reason:
      input.status === 'cancelled' ? input.cancellationReason?.trim() || null : null,
  };

  if (input.id && !input.version) throw new Error('Refresh to get the latest booking.');
  const res = input.id
    ? await supabase
        .from('bookings')
        .update(payload)
        .eq('id', input.id)
        .eq('updated_at', input.version!)
        .select('*')
        .single()
    : await supabase.from('bookings').insert(payload).select('*').single();

  if (res.error?.code === 'PGRST116')
    throw new Error('This booking has changed. Refresh and reopen it.');
  if (res.error) throw new Error(parseSupabaseError(res.error).message);
  return res.data as BookingRow;
}
