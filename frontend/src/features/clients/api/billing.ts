import { supabase } from '@/lib/supabase';

export const sections = { quotes: 'Quotes', invoices: 'Invoices', payments: 'Payment history' };
export type Section = keyof typeof sections;
export const pageSize = 10;

export function money(cents: number, currency: string) {
  if (!Number.isSafeInteger(cents) || !/^[A-Z]{3}$/.test(currency)) return 'Amount unavailable';
  return new Intl.NumberFormat(undefined, {
    style: 'currency', currency, currencyDisplay: 'code',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function billingDate(value: string) {
  // Due dates are calendar dates, independent of the viewer's time zone.
  const dateOnly = value.length === 10;
  return new Date(value).toLocaleDateString(undefined, {
    dateStyle: 'medium', timeZone: dateOnly ? 'UTC' : undefined,
  });
}

export async function loadBilling(section: Section, uid: string, page: number, signal: AbortSignal) {
  const start = page * pageSize;
  const query = supabase.from(section);
  // Fetch one extra row for pagination without a separate count request.
  const request = section === 'quotes'
    ? query.select('id,quote_number,version,sent_channel,status,currency,agency_fee_total_cents,third_party_estimate_cents,grand_total_cents,valid_until,created_at')
        .neq('status', 'draft')
    : section === 'invoices'
      ? query.select('id,invoice_number,status,currency,agency_fee_amount_cents,third_party_amount_cents,deposit_required_cents,amount_paid_cents,due_date,issued_at')
      : query.select('id,status,currency,payment_scope,amount_cents,receipt_number,created_at');
  const { data, error } = await request.eq('client_profile_id', uid)
    .order(section === 'invoices' ? 'issued_at' : 'created_at', { ascending: false })
    .order('id', { ascending: false }).range(start, start + pageSize).abortSignal(signal);
  if (error || !data) throw new Error('Billing unavailable');
  return data;
}

export type BillingRecord = Awaited<ReturnType<typeof loadBilling>>[number];
