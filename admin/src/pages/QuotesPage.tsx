import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Plus, RefreshCw, Trash2 } from 'lucide-react';
import { DataTable, type DataColumn } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import {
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
  calculateQuoteTotals,
  formatCurrencyCents,
  formatDate,
  parseDollarsToCents,
} from '@/lib/format';
import { listCases } from '@/services/casesService';
import {
  publishQuote,
  createOrVersionQuote,
  fetchQuoteItems,
  listQuotesAndInvoices,
  type QuoteDraftItemInput,
} from '@/services/quotesService';
import type {
  CaseRow,
  CostBucket,
  InvoiceRow,
  QuoteItemRow,
  QuoteItemType,
  QuoteRow,
} from '@/types/database';

type DraftLine = {
  id: string;
  cost_bucket: CostBucket;
  item_type: QuoteItemType;
  description: string;
  quantity: number;
  unitDollars: string;
};

import { QuoteOffer } from '../../../shared/QuoteOffer';
import { BillingReview } from '../../../shared/BillingReview';

export function QuotesPage() {
  const { session } = useAuth();
  return import.meta.env.DEV && import.meta.env.VITE_BILLING_REVIEW === 'true'
    ? <BillingReview key={session?.user.id} admin />
    : <AgencyQuotes />;
}

function AgencyQuotes() {
  const { session } = useAuth();
  const toast = useToast();

  const [tab, setTab] = useState<'quotes' | 'invoices'>('quotes');
  const [quotes, setQuotes] = useState<QuoteRow[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [cases, setCases] = useState<CaseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [missingSchema, setMissingSchema] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [formCaseId, setFormCaseId] = useState('');
  const [formValidUntil, setFormValidUntil] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formVersion, setFormVersion] = useState(1);
  const [lines, setLines] = useState<DraftLine[]>([
    {
      id: '1',
      cost_bucket: 'agency_fee',
      item_type: 'package',
      description: 'Agency coordination fee',
      quantity: 1,
      unitDollars: '999.99',
    },
  ]);

  const [selected, setSelected] = useState<QuoteRow | null>(null);
  const [selectedItems, setSelectedItems] = useState<QuoteItemRow[]>([]);
  const [sharing, setSharing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [qRes, cRes] = await Promise.all([listQuotesAndInvoices(), listCases()]);
    setQuotes(qRes.quotes);
    setInvoices(qRes.invoices);
    setMissingSchema(qRes.missingSchema);
    setCases(cRes.cases);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const caseMap = useMemo(
    () => new Map(cases.map((c) => [c.id, c])),
    [cases],
  );

  const draftTotals = useMemo(
    () =>
      calculateQuoteTotals(
        lines.map((l) => ({
          cost_bucket: l.cost_bucket,
          quantity: l.quantity,
          unit_amount_cents: parseDollarsToCents(l.unitDollars) ?? 0,
        })),
      ),
    [lines],
  );

  async function openQuote(q: QuoteRow) {
    setSelected(q);
    setSelectedItems([]);
    if (q.sent_channel === 'portal') return;
    try {
      setSelectedItems(await fetchQuoteItems(q.id));
    } catch {
      toast.error('Could not load quote items.');
    }
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    const targetCase = caseMap.get(formCaseId);
    if (!targetCase) {
      toast.error('Select a case for this quote.');
      return;
    }
    const validItems: QuoteDraftItemInput[] = [];
    for (const l of lines) {
      const unitCents = parseDollarsToCents(l.unitDollars);
      if (!l.description.trim() || unitCents === null) {
        toast.error('Complete description and valid amount on every line item.');
        return;
      }
      validItems.push({
        cost_bucket: l.cost_bucket,
        item_type: l.item_type,
        description: l.description,
        quantity: l.quantity,
        unit_amount_cents: unitCents,
      });
    }
    try {
      await createOrVersionQuote({
        caseId: targetCase.id,
        clientProfileId: targetCase.client_profile_id,
        version: formVersion,
        validUntil: formValidUntil || null,
        notes: formNotes || null,
        items: validItems,
        createdBy: session?.user.id ?? null,
      });
      toast.success('Quote created.');
      setCreateOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to create quote.');
    }
  }

  async function shareQuote() {
    if (!selected || sharing) return;
    setSharing(true);
    try {
      await publishQuote(selected.id);
      toast.success('Quote shared in the client portal.');
      setSelected(null);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to share quote.');
    } finally {
      setSharing(false);
    }
  }

  const quoteColumns: DataColumn<QuoteRow>[] = [
    {
      key: 'number',
      header: 'Quote',
      sortValue: (r) => r.quote_number,
      render: (r) => (
        <div>
          <p className="font-mono text-xs font-semibold text-[#B35C43] dark:text-[#DC8A72]">
            {r.quote_number} v{r.version}
          </p>
          <p className="text-[11px] text-[#667076]">
            {caseMap.get(r.case_id)?.case_number ?? '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'agency',
      header: 'Agency Fee',
      sortValue: (r) => r.agency_fee_total_cents,
      render: (r) => <span className="tabular-nums font-medium">{formatCurrencyCents(r.agency_fee_total_cents, r.currency)}</span>,
    },
    {
      key: 'third_party',
      header: '3rd-Party Est.',
      sortValue: (r) => r.third_party_estimate_cents,
      render: (r) => <span className="tabular-nums text-xs text-[#667076]">{formatCurrencyCents(r.third_party_estimate_cents, r.currency)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'delivery',
      header: 'Delivery',
      render: (r) => r.sent_channel === 'portal' ? 'Client portal' : <StatusBadge status={r.delivery_status} />,
    },
    {
      key: 'valid',
      header: 'Valid Until',
      render: (r) => <span className="tabular-nums text-xs">{formatDate(r.valid_until)}</span>,
    },
  ];

  const invoiceColumns: DataColumn<InvoiceRow>[] = [
    {
      key: 'number',
      header: 'Invoice',
      sortValue: (r) => r.invoice_number,
      render: (r) => (
        <span className="font-mono text-xs font-semibold text-[#B35C43] dark:text-[#DC8A72]">
          {r.invoice_number}
        </span>
      ),
    },
    {
      key: 'agency',
      header: 'Agency Fee',
      render: (r) => <span className="tabular-nums font-medium">{formatCurrencyCents(r.agency_fee_amount_cents, r.currency)}</span>,
    },
    {
      key: 'paid',
      header: 'Paid',
      render: (r) => <span className="tabular-nums">{formatCurrencyCents(r.amount_paid_cents, r.currency)}</span>,
    },
    {
      key: 'balance',
      header: 'Balance',
      render: (r) => (
        <span className="tabular-nums font-semibold">
          {formatCurrencyCents(Math.max(0, r.agency_fee_amount_cents - r.amount_paid_cents), r.currency)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'due',
      header: 'Due',
      render: (r) => <span className="tabular-nums text-xs">{formatDate(r.due_date)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-[#1C2428] dark:text-[#F4EFE6]">
            Quotes &amp; Invoices
          </h1>
          <p className="mt-1 text-sm text-[#5C666C] dark:text-[#9AAAB6]">
            Itemized agency service fees kept strictly separate from
            third-party medical &amp; travel estimates. Invoices generate
            transactionally on approval.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => void load()} className={SECONDARY_BTN_CLASS}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button type="button" disabled={missingSchema} onClick={() => setCreateOpen(true)} className={PRIMARY_BTN_CLASS}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Create Quote</span>
          </button>
        </div>
      </div>

      {missingSchema ? (
        <SchemaNotice
          message="Quote and invoice tables are not yet created. Run migration 202612290003."
          migrations={['202612290003_cases_quotes_bookings_payments_support.sql']}
        />
      ) : null}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('quotes')}
          className={`cursor-pointer rounded-full border px-4 py-1.5 text-xs font-semibold ${
            tab === 'quotes'
              ? 'border-[#1C2428] bg-[#1C2428] text-[#FAF7F2] dark:border-[#E7DEC9] dark:bg-[#E7DEC9] dark:text-[#10222E]'
              : 'border-[#DDD2C1] dark:border-white/15'
          }`}
        >
          Quotes ({quotes.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('invoices')}
          className={`cursor-pointer rounded-full border px-4 py-1.5 text-xs font-semibold ${
            tab === 'invoices'
              ? 'border-[#1C2428] bg-[#1C2428] text-[#FAF7F2] dark:border-[#E7DEC9] dark:bg-[#E7DEC9] dark:text-[#10222E]'
              : 'border-[#DDD2C1] dark:border-white/15'
          }`}
        >
          Invoices ({invoices.length})
        </button>
      </div>

      {tab === 'quotes' ? (
        <DataTable
          rows={quotes}
          columns={quoteColumns}
          rowKey={(r) => r.id}
          loading={loading}
          onRowClick={(r) => void openQuote(r)}
          emptyTitle="No quotes yet"
          emptyDescription="Create an itemized quote linked to a client case."
        />
      ) : (
        <DataTable
          rows={invoices}
          columns={invoiceColumns}
          rowKey={(r) => r.id}
          loading={loading}
          emptyTitle="No invoices issued yet"
          emptyDescription="Invoices are generated transactionally when a quote is approved."
        />
      )}

      {/* Create Quote Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Itemized Quote" size="lg">
        <form onSubmit={(e) => void handleCreate(e)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className={FIELD_LABEL_CLASS}>Case *</label>
              <select required className={FIELD_INPUT_CLASS} value={formCaseId} onChange={(e) => setFormCaseId(e.target.value)}>
                <option value="">Select case…</option>
                {cases.map((c) => (
                  <option key={c.id} value={c.id}>{c.case_number} · {c.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Version</label>
              <input type="number" min={1} className={FIELD_INPUT_CLASS} value={formVersion} onChange={(e) => setFormVersion(Number(e.target.value) || 1)} />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Valid Until</label>
              <input type="date" className={FIELD_INPUT_CLASS} value={formValidUntil} onChange={(e) => setFormValidUntil(e.target.value)} />
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className={FIELD_LABEL_CLASS}>Line Items</p>
              <button
                type="button"
                onClick={() =>
                  setLines((prev) => [
                    ...prev,
                    {
                      id: `${Date.now()}`,
                      cost_bucket: 'third_party_estimate',
                      item_type: 'medical',
                      description: '',
                      quantity: 1,
                      unitDollars: '0.00',
                    },
                  ])
                }
                className="text-xs font-semibold text-[#B35C43] hover:underline"
              >
                + Add line
              </button>
            </div>
            {lines.map((line) => (
              <div key={line.id} className="grid gap-2 rounded-lg border border-[#EFE7DA] p-3 sm:grid-cols-12 dark:border-white/10">
                <select
                  value={line.cost_bucket}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((x) => x.id === line.id ? { ...x, cost_bucket: e.target.value as CostBucket } : x),
                    )
                  }
                  className="rounded border border-[#DDD2C1] bg-[#FAF7F2] px-2 py-1.5 text-xs sm:col-span-3 dark:border-white/14 dark:bg-[#0D171F]"
                >
                  <option value="agency_fee">Agency fee</option>
                  <option value="third_party_estimate">3rd-party estimate</option>
                </select>
                <input
                  value={line.description}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((x) => x.id === line.id ? { ...x, description: e.target.value } : x),
                    )
                  }
                  placeholder="Description"
                  className="rounded border border-[#DDD2C1] bg-[#FAF7F2] px-2.5 py-1.5 text-xs sm:col-span-4 dark:border-white/14 dark:bg-[#0D171F]"
                />
                <input
                  type="number"
                  min={1}
                  value={line.quantity}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((x) => x.id === line.id ? { ...x, quantity: Number(e.target.value) || 1 } : x),
                    )
                  }
                  className="rounded border border-[#DDD2C1] bg-[#FAF7F2] px-2 py-1.5 text-xs sm:col-span-2 dark:border-white/14 dark:bg-[#0D171F]"
                />
                <input
                  value={line.unitDollars}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((x) => x.id === line.id ? { ...x, unitDollars: e.target.value } : x),
                    )
                  }
                  placeholder="USD"
                  className="rounded border border-[#DDD2C1] bg-[#FAF7F2] px-2 py-1.5 text-xs sm:col-span-2 dark:border-white/14 dark:bg-[#0D171F]"
                />
                <button
                  type="button"
                  disabled={lines.length === 1}
                  onClick={() => setLines((prev) => prev.filter((x) => x.id !== line.id))}
                  className="inline-flex cursor-pointer items-center justify-center rounded p-1 text-[#9E3929] disabled:opacity-30 sm:col-span-1"
                  aria-label="Remove line item"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-[#E5DDD0] bg-[#FAF7F2] p-4 text-xs dark:border-white/10 dark:bg-[#0D171F]">
            <div className="flex justify-between">
              <span>Agency service fees:</span>
              <strong className="tabular-nums">{formatCurrencyCents(draftTotals.agencyFeeTotalCents)}</strong>
            </div>
            <div className="mt-1 flex justify-between text-[#667076]">
              <span>Third-party estimated costs (separate):</span>
              <span className="tabular-nums">{formatCurrencyCents(draftTotals.thirdPartyTotalCents)}</span>
            </div>
            <div className="mt-2 flex justify-between border-t border-[#E5DDD0] pt-2 text-sm font-semibold dark:border-white/10">
              <span>Combined Estimate:</span>
              <span className="tabular-nums">{formatCurrencyCents(draftTotals.grandTotalCents)}</span>
            </div>
          </div>

          <textarea rows={2} aria-label="Client-visible terms" placeholder="Terms visible to the client…" value={formNotes} onChange={(e) => setFormNotes(e.target.value)} className={FIELD_INPUT_CLASS} />

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className={SECONDARY_BTN_CLASS}>Cancel</button>
            <button type="submit" className={PRIMARY_BTN_CLASS}>Save Draft Quote</button>
          </div>
        </form>
      </Modal>

      {/* Quote Detail Drawer */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        variant="drawer"
        size="lg"
        title={selected ? `${selected.quote_number} (v${selected.version})` : 'Quote'}
      >
        {selected ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={selected.status} />
              {selected.sent_channel === 'portal' ? 'Client portal' : <StatusBadge status={selected.delivery_status} />}
            </div>

            <div className="space-y-2 rounded-xl border border-[#EFE7DA] p-4 text-xs dark:border-white/10">
              {selected.sent_channel === 'portal' && <QuoteOffer key={selected.id} quote={selected} />}
              {selectedItems.map((it) => (
                <div key={it.id} className="flex items-center justify-between gap-3 py-1">
                  <span>
                    <StatusBadge status={it.cost_bucket === 'agency_fee' ? 'accent' : 'neutral'} label={it.cost_bucket === 'agency_fee' ? 'Agency' : '3rd-party'} />{' '}
                    {it.description} × {it.quantity}
                  </span>
                  <span className="tabular-nums font-medium">{formatCurrencyCents(it.line_total_cents)}</span>
                </div>
              ))}
              <div className="mt-2 border-t border-[#EFE7DA] pt-2 dark:border-white/10">
                <div className="flex justify-between font-semibold">
                  <span>Agency Fee Total</span>
                  <span className="tabular-nums">{formatCurrencyCents(selected.agency_fee_total_cents)}</span>
                </div>
                <div className="flex justify-between text-[#667076]">
                  <span>Third-Party Estimates</span>
                  <span className="tabular-nums">{formatCurrencyCents(selected.third_party_estimate_cents)}</span>
                </div>
              </div>
            </div>

            {selected.status === 'draft' && (
              <div className="space-y-3">
                {selected.notes && <p className="whitespace-pre-wrap">{selected.notes}</p>}
                <p className="text-sm">Sharing locks this quote for client review. Approval issues an agency-fee invoice. No email or WhatsApp message will be sent.</p>
                <button type="button" disabled={sharing || !selectedItems.length}
                  onClick={() => void shareQuote()} className={PRIMARY_BTN_CLASS}>
                  {sharing ? 'Sharing…' : 'Share in client portal'}
                </button>
              </div>
            )}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
