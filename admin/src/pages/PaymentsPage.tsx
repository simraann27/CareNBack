import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Plus, RefreshCw, ShieldAlert } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { localPayments, StripeReview } from '../../../shared/StripeReview';
import { DataTable, type DataColumn } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import {
  DANGER_BTN_CLASS,
  FIELD_INPUT_CLASS,
  FIELD_LABEL_CLASS,
  PRIMARY_BTN_CLASS,
  SchemaNotice,
  SECONDARY_BTN_CLASS,
} from '@/components/ui/SchemaNotice';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuth } from '@/hooks/useAuth';
import {
  formatCurrencyCents,
  formatDate,
  parseDollarsToCents,
} from '@/lib/format';
import {
  createRefundRequest,
  listPaymentsAndRefunds,
  recordPayment,
  reviewRefundRequest,
  type PayableInvoice,
} from '@/services/paymentsService';
import type {
  PaymentRow,
  PaymentStatus,
  PaymentVerificationSource,
  RefundRow,
} from '@/types/database';

import { BillingReview } from '../../../shared/BillingReview';

export function PaymentsPage() {
  const { session } = useAuth();
  const { pathname } = useLocation();
  if (localPayments && pathname === '/payments/stripe') return <StripeReview key={session?.user.id} admin />;
  return import.meta.env.DEV && import.meta.env.VITE_BILLING_REVIEW === 'true'
    ? <BillingReview key={session?.user.id} admin invoicesOnly />
    : <AgencyPayments />;
}

function AgencyPayments() {
  const { session } = useAuth();
  const toast = useToast();

  const [tab, setTab] = useState<'payments' | 'refunds'>('payments');
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [refunds, setRefunds] = useState<RefundRow[]>([]);
  const [invoices, setInvoices] = useState<PayableInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [missingSchema, setMissingSchema] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [payModal, setPayModal] = useState(false);
  const [invoiceId, setInvoiceId] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [scope, setScope] = useState<'agency_fee' | 'authorized_third_party'>('agency_fee');
  const [methodLabel, setMethodLabel] = useState('Wire / ACH');
  const [providerName, setProviderName] = useState('');
  const [externalRef, setExternalRef] = useState('');
  const [receiptNumber, setReceiptNumber] = useState('');
  const [payStatus, setPayStatus] = useState<PaymentStatus>('pending');
  const [verification, setVerification] = useState<PaymentVerificationSource>('unverified');
  const [failureReason, setFailureReason] = useState('');

  const [refundTarget, setRefundTarget] = useState<PaymentRow | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');

  const [reviewTarget, setReviewTarget] = useState<RefundRow | null>(null);
  const [extRefundRef, setExtRefundRef] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const res = await listPaymentsAndRefunds();
    setPayments(res.payments);
    setRefunds(res.refunds);
    setInvoices(res.invoices);
    setMissingSchema(res.missingSchema);
    setLoadError(res.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleRecordPayment(e: FormEvent) {
    e.preventDefault();
    const inv = invoices.find((i) => i.id === invoiceId);
    const cents = parseDollarsToCents(amountStr);
    if (!inv || !cents || cents <= 0) {
      toast.error('Select an invoice and enter a positive USD amount.');
      return;
    }
    try {
      await recordPayment({
        invoiceId: inv.id,
        previousPaid: inv.amount_paid_cents,
        paymentScope: scope,
        paymentMethodLabel: methodLabel,
        providerName,
        externalReference: externalRef || null,
        receiptNumber: receiptNumber || null,
        amountCents: cents,
        status: payStatus,
        verificationSource: verification,
        failureReason: failureReason || null,
      });
      toast.success('Payment reference recorded & audit logged.');
      setPayModal(false);
      setExternalRef('');
      setReceiptNumber('');
      setPayStatus('pending');
      setVerification('unverified');
      setInvoiceId('');
      setFailureReason('');
      setAmountStr('');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to record payment.');
    }
  }

  async function handleRequestRefund(e: FormEvent) {
    e.preventDefault();
    if (!refundTarget) return;
    const cents = parseDollarsToCents(refundAmount);
    if (!cents || cents <= 0 || cents > refundTarget.amount_cents) {
      toast.error('Refund amount must be between $0.01 and the original payment amount.');
      return;
    }
    try {
      await createRefundRequest({
        paymentId: refundTarget.id,
        invoiceId: refundTarget.invoice_id,
        amountCents: cents,
        reason: refundReason,
        requestedBy: session?.user.id ?? null,
      });
      toast.success('Refund request created.');
      setRefundTarget(null);
      setRefundReason('');
      await load();
      setTab('refunds');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Request failed.');
    }
  }

  async function handleReviewRefund(status: 'approved' | 'rejected' | 'processed') {
    if (!reviewTarget) return;
    try {
      await reviewRefundRequest({
        refundId: reviewTarget.id,
        status,
        externalRefundRef: extRefundRef,
        notes: reviewNotes,
      });
      toast.success(`Refund marked ${status}.`);
      setReviewTarget(null);
      setExtRefundRef('');
      setReviewNotes('');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Review failed.');
    }
  }

  const paymentColumns: DataColumn<PaymentRow>[] = [
    {
      key: 'ref',
      header: 'Reference',
      render: (r) => (
        <div>
          <p className="font-mono text-xs font-medium">
            {r.external_reference || 'Unverified'}
          </p>
          <p className="text-[11px] text-[#667076]">
            {r.payment_scope === 'agency_fee' ? 'Agency fee' : 'Authorized 3rd-party'} · {r.payment_method_label || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      sortValue: (r) => r.amount_cents,
      render: (r) => (
        <span className="tabular-nums font-semibold">
          {formatCurrencyCents(r.amount_cents, r.currency)}
        </span>
      ),
    },
    {
      key: 'verification',
      header: 'Verification',
      render: (r) => <StatusBadge status={r.verification_source} />,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'date',
      header: 'Recorded',
      sortValue: (r) => r.created_at,
      render: (r) => <span className="tabular-nums text-xs">{formatDate(r.created_at)}</span>,
    },
    {
      key: 'actions',
      header: '',
      render: (r) =>
        ['succeeded', 'partially_refunded'].includes(r.status) ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setRefundTarget(r);
              setRefundAmount(r.status === 'succeeded' ? (r.amount_cents / 100).toFixed(2) : '');
            }}
            className="cursor-pointer rounded border border-[#D8CCB9] px-2.5 py-1 text-[11px] font-semibold hover:bg-[#F3EDE3] dark:border-white/15"
          >
            Request Refund
          </button>
        ) : null,
    },
  ];

  const refundColumns: DataColumn<RefundRow>[] = [
    {
      key: 'amount',
      header: 'Amount',
      render: (r) => (
        <span className="tabular-nums font-semibold">
          {formatCurrencyCents(r.amount_cents, r.currency)}
        </span>
      ),
    },
    { key: 'reason', header: 'Reason', render: (r) => <span className="text-xs">{r.reason}</span> },
    {
      key: 'ref',
      header: 'External Ref',
      render: (r) => <span className="font-mono text-[11px]">{r.external_refund_ref || '—'}</span>,
    },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: '',
      render: (r) =>
        r.status !== 'processed' && r.status !== 'rejected' ? (
          <button
            type="button"
            onClick={() => setReviewTarget(r)}
            className="cursor-pointer rounded border border-[#D8CCB9] px-2.5 py-1 text-[11px] font-semibold hover:bg-[#F3EDE3] dark:border-white/15"
          >
            Review
          </button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-[#1C2428] dark:text-[#F4EFE6]">
            Payments &amp; Refunds
          </h1>
          <p className="mt-1 text-sm text-[#5C666C] dark:text-[#9AAAB6]">
            Tracks transaction references, agency fee deposits, balances, and
            refund approvals. Card numbers and CVVs are never collected or stored.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {localPayments && <Link className={SECONDARY_BTN_CLASS} to="/payments/stripe">Stripe test payments</Link>}
          <button type="button" onClick={() => void load()} className={SECONDARY_BTN_CLASS}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button type="button" disabled={loading || !!loadError} onClick={() => setPayModal(true)} className={PRIMARY_BTN_CLASS}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Record Verified Payment</span>
          </button>
        </div>
      </div>

      {loadError && !missingSchema && <p role="alert">Billing records unavailable. {loadError}</p>}
      {missingSchema ? (
        <SchemaNotice
          message="Payment and refund tables are not yet created. Run migration 202612290003."
          migrations={['202612290003_cases_quotes_bookings_payments_support.sql']}
        />
      ) : (
        <div className="flex items-start gap-2.5 rounded-lg border border-[#E2D8C8] bg-[#FAF7F2] px-4 py-3 text-xs text-[#4E585E] dark:border-white/10 dark:bg-[#0D171F] dark:text-[#9AAAB6]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#B35C43]" aria-hidden="true" />
          <span>
            {localPayments && 'Stripe test payments are separate from these records. '}
            Database constraints block marking any payment <code>succeeded</code> without an
            external reference and verified source.
          </span>
        </div>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('payments')}
          className={`cursor-pointer rounded-full border px-4 py-1.5 text-xs font-semibold ${
            tab === 'payments'
              ? 'border-[#1C2428] bg-[#1C2428] text-[#FAF7F2] dark:border-[#E7DEC9] dark:bg-[#E7DEC9] dark:text-[#10222E]'
              : 'border-[#DDD2C1] dark:border-white/15'
          }`}
        >
          Payments ({payments.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('refunds')}
          className={`cursor-pointer rounded-full border px-4 py-1.5 text-xs font-semibold ${
            tab === 'refunds'
              ? 'border-[#1C2428] bg-[#1C2428] text-[#FAF7F2] dark:border-[#E7DEC9] dark:bg-[#E7DEC9] dark:text-[#10222E]'
              : 'border-[#DDD2C1] dark:border-white/15'
          }`}
        >
          Refunds ({refunds.length})
        </button>
      </div>

      {tab === 'payments' ? (
        <DataTable
          rows={payments}
          columns={paymentColumns}
          rowKey={(r) => r.id}
          loading={loading}
          emptyTitle="No payment transactions recorded"
          emptyDescription="Verified payment references linked to issued invoices appear here."
        />
      ) : (
        <DataTable
          rows={refunds}
          columns={refundColumns}
          rowKey={(r) => r.id}
          loading={loading}
          emptyTitle="No refund requests"
          emptyDescription="Requested refunds and approval history appear here."
        />
      )}

      <Modal open={payModal} onClose={() => setPayModal(false)} title="Record Payment Reference" subtitle="Never enter card numbers or CVVs." size="md">
        <form onSubmit={(e) => void handleRecordPayment(e)} className="space-y-4">
          <div>
            <label className={FIELD_LABEL_CLASS}>Invoice *</label>
            <select required className={FIELD_INPUT_CLASS} value={invoiceId} onChange={(e) => setInvoiceId(e.target.value)}>
              <option value="">Select issued invoice…</option>
              {invoices.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.invoice_number} — Fee {formatCurrencyCents(inv.agency_fee_amount_cents)} (Paid {formatCurrencyCents(inv.amount_paid_cents)})
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={FIELD_LABEL_CLASS}>Amount (USD) *</label>
              <input required className={FIELD_INPUT_CLASS} value={amountStr} onChange={(e) => setAmountStr(e.target.value)} placeholder="999.99" />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Scope</label>
              <select className={FIELD_INPUT_CLASS} value={scope} onChange={(e) => setScope(e.target.value as 'agency_fee' | 'authorized_third_party')}>
                <option value="agency_fee">Agency fee</option>
                <option value="authorized_third_party">Authorized third-party</option>
              </select>
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Status</label>
              <select className={FIELD_INPUT_CLASS} value={payStatus} onChange={(e) => setPayStatus(e.target.value as PaymentStatus)}>
                <option value="pending">Pending</option>
                <option value="succeeded">Succeeded (Verified only)</option>
                <option value="failed">Failed</option>
              </select>
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Verification Source</label>
              <select className={FIELD_INPUT_CLASS} value={verification} onChange={(e) => setVerification(e.target.value as PaymentVerificationSource)}>
                <option value="unverified">Unverified</option>
                <option value="bank_reconciled">Bank reconciled</option>
                <option value="manual_override">Audited manual override</option>
              </select>
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>External Transaction Ref</label>
              <input className={FIELD_INPUT_CLASS} value={externalRef} onChange={(e) => setExternalRef(e.target.value)} placeholder="e.g., pi_... or UTR/wire ref" />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Receipt Number</label>
              <input className={FIELD_INPUT_CLASS} value={receiptNumber} onChange={(e) => setReceiptNumber(e.target.value)} />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Method Label</label>
              <input className={FIELD_INPUT_CLASS} value={methodLabel} onChange={(e) => setMethodLabel(e.target.value)} />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Provider Name</label>
              <input className={FIELD_INPUT_CLASS} value={providerName} onChange={(e) => setProviderName(e.target.value)} placeholder="e.g., Bank Wire / Stripe" />
            </div>
          </div>
          {payStatus === 'failed' ? (
            <input placeholder="Failure reason…" className={FIELD_INPUT_CLASS} value={failureReason} onChange={(e) => setFailureReason(e.target.value)} />
          ) : null}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPayModal(false)} className={SECONDARY_BTN_CLASS}>Cancel</button>
            <button type="submit" className={PRIMARY_BTN_CLASS}>Record Transaction</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(refundTarget)} onClose={() => setRefundTarget(null)} title="Request Refund">
        <form onSubmit={(e) => void handleRequestRefund(e)} className="space-y-4">
          <div>
            <label className={FIELD_LABEL_CLASS}>Refund Amount (USD) *</label>
            <input required className={FIELD_INPUT_CLASS} value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} />
          </div>
          <div>
            <label className={FIELD_LABEL_CLASS}>Reason *</label>
            <textarea required rows={3} className={FIELD_INPUT_CLASS} value={refundReason} onChange={(e) => setRefundReason(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRefundTarget(null)} className={SECONDARY_BTN_CLASS}>Cancel</button>
            <button type="submit" className={PRIMARY_BTN_CLASS}>Submit Request</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(reviewTarget)} onClose={() => setReviewTarget(null)} title="Review Refund Request">
        <div className="space-y-4">
          <p className="text-sm text-[#4E585E] dark:text-[#A9B7C2]">
            {reviewTarget ? `Amount: ${formatCurrencyCents(reviewTarget.amount_cents)} — ${reviewTarget.reason}` : ''}
          </p>
          <div>
            <label className={FIELD_LABEL_CLASS}>External Refund Reference (required for Processed)</label>
            <input className={FIELD_INPUT_CLASS} value={extRefundRef} onChange={(e) => setExtRefundRef(e.target.value)} />
          </div>
          <div>
            <label className={FIELD_LABEL_CLASS}>Review Notes</label>
            <textarea rows={2} className={FIELD_INPUT_CLASS} value={reviewNotes} onChange={(e) => setReviewNotes(e.target.value)} />
          </div>
          <div className="flex flex-wrap gap-2">
            {reviewTarget?.status === 'requested' && <button type="button" onClick={() => void handleReviewRefund('approved')} className={SECONDARY_BTN_CLASS}>Approve</button>}
            {reviewTarget?.status === 'approved' && <button type="button" disabled={!extRefundRef.trim()} onClick={() => void handleReviewRefund('processed')} className={PRIMARY_BTN_CLASS}>Mark Processed</button>}
            <button type="button" onClick={() => void handleReviewRefund('rejected')} className={DANGER_BTN_CLASS}>Reject</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
