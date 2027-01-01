import { supabase } from '@/lib/supabase';
import { parseSupabaseError } from '@/lib/supabaseErrors';
import type {
  InvoiceRow,
  PaymentRow,
  PaymentStatus,
  PaymentVerificationSource,
  RefundRow,
} from '@/types/database';

export async function listPaymentsAndRefunds(): Promise<{
  payments: PaymentRow[];
  refunds: RefundRow[];
  invoices: InvoiceRow[];
  error: string | null;
  missingSchema: boolean;
}> {
  const [payRes, refRes, invRes] = await Promise.allSettled([
    supabase
      .from('payments')
      .select('*')
      .order('created_at', { ascending: false }),
    supabase
      .from('refunds')
      .select('*')
      .order('created_at', { ascending: false }),
    supabase
      .from('invoices')
      .select('*')
      .order('issued_at', { ascending: false }),
  ]);

  if (payRes.status === 'fulfilled' && payRes.value.error) {
    const parsed = parseSupabaseError(payRes.value.error);
    return {
      payments: [],
      refunds: [],
      invoices: [],
      error: parsed.message,
      missingSchema: parsed.isMissingSchema,
    };
  }
  if (payRes.status === 'rejected') {
    const parsed = parseSupabaseError(payRes.reason);
    return {
      payments: [],
      refunds: [],
      invoices: [],
      error: parsed.message,
      missingSchema: parsed.isMissingSchema,
    };
  }

  return {
    payments: (payRes.value.data ?? []) as PaymentRow[],
    refunds:
      refRes.status === 'fulfilled' && !refRes.value.error
        ? ((refRes.value.data ?? []) as RefundRow[])
        : [],
    invoices:
      invRes.status === 'fulfilled' && !invRes.value.error
        ? ((invRes.value.data ?? []) as InvoiceRow[])
        : [],
    error: null,
    missingSchema: false,
  };
}

/**
 * Records a payment transaction reference (NO card numbers, CVVs, or credentials).
 * Enforces external reference + verified source before allowing 'succeeded'.
 */
export async function recordPayment(input: {
  invoiceId: string | null;
  caseId: string | null;
  clientProfileId: string;
  paymentScope: 'agency_fee' | 'authorized_third_party';
  paymentMethodLabel: string;
  providerName: string;
  externalReference: string | null;
  receiptNumber: string | null;
  amountCents: number;
  status: PaymentStatus;
  verificationSource: PaymentVerificationSource;
  failureReason: string | null;
  recordedBy: string | null;
}): Promise<PaymentRow> {
  if (input.amountCents <= 0) {
    throw new Error('Payment amount must be greater than zero.');
  }
  const ref = input.externalReference?.trim() || null;
  if (input.status === 'succeeded') {
    if (!ref) {
      throw new Error(
        'An external transaction reference is required to mark a payment succeeded.',
      );
    }
    if (input.verificationSource === 'unverified') {
      throw new Error(
        'Select a verified source (webhook verified, bank reconciled, or audited manual override) before marking payment succeeded.',
      );
    }
  }

  const { data, error } = await supabase
    .from('payments')
    .insert({
      invoice_id: input.invoiceId || null,
      case_id: input.caseId || null,
      client_profile_id: input.clientProfileId,
      payment_scope: input.paymentScope,
      payment_method_label: input.paymentMethodLabel.trim() || null,
      provider_name: input.providerName.trim() || null,
      external_reference: ref,
      receipt_number: input.receiptNumber?.trim() || null,
      amount_cents: Math.round(input.amountCents),
      currency: 'USD',
      status: input.status,
      verification_source: input.verificationSource,
      verified_at:
        input.verificationSource !== 'unverified'
          ? new Date().toISOString()
          : null,
      failure_reason:
        input.status === 'failed' ? input.failureReason?.trim() || null : null,
      recorded_by: input.recordedBy,
    })
    .select('*')
    .single();

  if (error) throw new Error(parseSupabaseError(error).message);

  // Sync invoice paid total when a verified succeeded payment is linked to an invoice.
  if (input.status === 'succeeded' && input.invoiceId) {
    const { data: inv } = await supabase
      .from('invoices')
      .select('amount_paid_cents, agency_fee_amount_cents, third_party_amount_cents')
      .eq('id', input.invoiceId)
      .maybeSingle();

    if (inv) {
      const nextPaid = (inv.amount_paid_cents ?? 0) + Math.round(input.amountCents);
      const targetTotal =
        input.paymentScope === 'agency_fee'
          ? inv.agency_fee_amount_cents
          : inv.agency_fee_amount_cents + inv.third_party_amount_cents;
      await supabase
        .from('invoices')
        .update({
          amount_paid_cents: nextPaid,
          status: nextPaid >= targetTotal && targetTotal > 0 ? 'paid' : 'partially_paid',
        })
        .eq('id', input.invoiceId);
    }
  }

  await supabase.rpc('log_admin_audit', {
    _action: `payment.recorded_${input.status}`,
    _entity_type: 'payment',
    _entity_id: (data as PaymentRow).id,
    _summary: `Recorded ${input.status} payment (${input.amountCents} cents, ${input.verificationSource})`,
    _metadata: { external_reference: ref, scope: input.paymentScope },
    _severity: 'security',
  });

  return data as PaymentRow;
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
