import { supabase } from '@/lib/supabase';
import { parseSupabaseError } from '@/lib/supabaseErrors';
import type {
  InvoiceRow,
  PaymentRow,
  PaymentStatus,
  PaymentVerificationSource,
  RefundRow,
} from '@/types/database';

export type PayableInvoice = Pick<InvoiceRow, 'id' | 'invoice_number' | 'agency_fee_amount_cents' | 'amount_paid_cents'>;

export async function listPaymentsAndRefunds(): Promise<{
  payments: PaymentRow[];
  refunds: RefundRow[];
  invoices: PayableInvoice[];
  error: string | null;
  missingSchema: boolean;
}> {
  try {
    const [payments, refunds, invoices] = await Promise.all([
      supabase.from('payments').select('*').order('created_at', { ascending: false }).throwOnError(),
      supabase.from('refunds').select('*').order('created_at', { ascending: false }).throwOnError(),
      supabase.from('invoices').select('id,invoice_number,agency_fee_amount_cents,amount_paid_cents')
        .in('status', ['issued', 'overdue', 'partially_paid']).eq('currency', 'USD')
        .order('issued_at', { ascending: false }).throwOnError(),
    ]);
    return { payments: payments.data, refunds: refunds.data, invoices: invoices.data, error: null, missingSchema: false };
  } catch (error) {
    const parsed = parseSupabaseError(error);
    return { payments: [], refunds: [], invoices: [], error: parsed.message, missingSchema: parsed.isMissingSchema };
  }
}

/**
 * Records a payment transaction reference (NO card numbers, CVVs, or credentials).
 * Enforces external reference + verified source before allowing 'succeeded'.
 */
export async function recordPayment(input: {
  invoiceId: string;
  previousPaid: number;
  paymentScope: 'agency_fee' | 'authorized_third_party';
  paymentMethodLabel: string;
  providerName: string;
  externalReference: string | null;
  receiptNumber: string | null;
  amountCents: number;
  status: PaymentStatus;
  verificationSource: PaymentVerificationSource;
  failureReason: string | null;
}) {
  const { error } = await supabase.rpc('record_invoice_payment', {
    _invoice: input.invoiceId,
    _entry: {
      scope: input.paymentScope, method: input.paymentMethodLabel.trim(), previous: input.previousPaid,
      provider: input.providerName.trim(), reference: input.externalReference,
      receipt: input.receiptNumber, amount: input.amountCents, status: input.status,
      verification: input.verificationSource, reason: input.failureReason,
    },
  });
  if (error) {
    if (error.code === 'PGRST202') throw new Error('Payment recording requires the billing integrity migration.');
    if (error.code === '23505') throw new Error('This transaction reference is already recorded.');
    throw new Error(parseSupabaseError(error).message);
  }
}

export async function createRefundRequest(input: {
  paymentId: string;
  invoiceId: string | null;
  amountCents: number;
  reason: string;
  requestedBy: string | null;
}): Promise<RefundRow> {
  const { data, error } = await supabase
    .from('refunds')
    .insert({
      payment_id: input.paymentId,
      invoice_id: input.invoiceId,
      amount_cents: Math.round(input.amountCents),
      currency: 'USD',
      reason: input.reason.trim(),
      status: 'requested',
      requested_by: input.requestedBy,
    })
    .select('*')
    .single();
  if (error) throw new Error(parseSupabaseError(error).message);
  return data as RefundRow;
}

export async function reviewRefundRequest(input: {
  refundId: string;
  status: 'approved' | 'rejected' | 'processed';
  externalRefundRef?: string;
  notes?: string;
}): Promise<void> {
  const { error } = await supabase.rpc('review_refund_request', {
    _refund_id: input.refundId,
    _status: input.status,
    _external_refund_ref: input.externalRefundRef?.trim() || null,
    _notes: input.notes?.trim() || null,
  });
  if (error) throw new Error(parseSupabaseError(error).message);
}
