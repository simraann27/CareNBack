import { CreditCard, RefreshCw } from 'lucide-react';
import { useLocation, Link } from 'react-router-dom';
import { CheckoutButton, StripeReview, localPayments } from '../../../../../shared/StripeReview';
import { QuoteOffer } from '../../../../../shared/QuoteOffer';
import { BillingReview } from '../../../../../shared/BillingReview';
import { useEffect, useState } from 'react';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { PortalPageHeader } from '@/features/clients/components/PortalPageHeader';
import { PortalEmptyState, PortalErrorState, PortalLoadingState } from '@/features/clients/components/PortalStateCard';
import { billingDate, loadBilling, money, pageSize, sections, type BillingRecord, type Section } from '../api/billing';

const button = 'inline-flex items-center justify-center gap-2 rounded-xl border border-current/20 px-4 py-2.5 text-sm font-medium hover:bg-teal-500/10 disabled:opacity-40';
const empty = {
  quotes: 'Your coordinator’s quotes will appear here once shared.',
  invoices: 'Invoices will appear here once issued.',
  payments: 'Recorded payments and their statuses will appear here.',
};

function RecordCard({ row, onDecision }: { row: BillingRecord; onDecision: (message: string) => void }) {
  const amount = (cents: number) => money(cents, row.currency);
  const fields: [string, string][] = [];
  let title: string;
  if ('quote_number' in row) {
    title = row.quote_number + ' · Version ' + row.version;
    fields.push(['Created', billingDate(row.created_at)]);
    if (row.valid_until) fields.push(['Valid until', billingDate(row.valid_until)]);
    fields.push(['Agency fee', amount(row.agency_fee_total_cents)],
      ['Third-party estimate', amount(row.third_party_estimate_cents)],
      ['Quoted total', amount(row.grand_total_cents)]);
  } else if ('invoice_number' in row) {
    title = row.invoice_number;
    fields.push(['Issued', billingDate(row.issued_at)]);
    if (row.due_date && row.status !== 'void') fields.push(['Due date', billingDate(row.due_date)]);
    fields.push(['Agency fee', amount(row.agency_fee_amount_cents)],
      ['Third-party charges', amount(row.third_party_amount_cents)],
      ['Original deposit', amount(row.deposit_required_cents)],
      ['Recorded paid', amount(row.amount_paid_cents)]);
  } else {
    title = row.payment_scope === 'agency_fee' ? 'Agency fee' : 'Third-party payment';
    fields.push(['Recorded', billingDate(row.created_at)]);
    if (row.receipt_number) fields.push(['Receipt', row.receipt_number]);
    fields.push(['Original amount', amount(row.amount_cents)]);
  }
  return (
    <article className="min-w-0 rounded-2xl border border-stone-300/60 bg-white/75 p-5 [overflow-wrap:anywhere] dark:border-white/10 dark:bg-white/5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">{title}</h2>
        <span className="rounded-full bg-teal-500/10 px-3 py-1 text-xs font-semibold capitalize">
          {row.status.replaceAll('_', ' ')}
        </span>
      </div>
      <dl className="mt-4 space-y-2 text-sm">
        {fields.map(([label, value]) => (
          <div key={label} className="flex flex-wrap justify-between gap-x-4 gap-y-1 last:border-t last:border-current/15 last:pt-3 last:font-semibold">
            <dt className="opacity-80">{label}</dt>
            <dd className="tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {localPayments && 'invoice_number' in row && row.currency === 'USD' &&
        ['issued', 'overdue', 'partially_paid'].includes(row.status) && row.third_party_amount_cents === 0 &&
        row.agency_fee_amount_cents - row.amount_paid_cents >= 50 &&
        <CheckoutButton invoice={row.id} amount={row.agency_fee_amount_cents - row.amount_paid_cents} />}
      {'quote_number' in row && row.sent_channel === 'portal' && (
        <QuoteOffer quote={row} onDecision={onDecision} />
      )}
    </article>
  );
}

function Records({ section, uid, page, retry, navigate, onDecision }: {
  section: Section;
  uid: string;
  page: number;
  retry: () => void;
  onDecision: (message: string) => void;
  navigate: (next: number) => void;
}) {
  const [rows, setRows] = useState<BillingRecord[] | null>();
  useEffect(() => {
    const controller = new AbortController();
    loadBilling(section, uid, page, controller.signal).then(
      (data) => { if (!controller.signal.aborted) setRows(data); },
      () => { if (!controller.signal.aborted) setRows(null); },
    );
    return () => controller.abort();
  }, [uid, section, page]);
  if (rows === undefined) return <PortalLoadingState label="Loading billing records…" />;
  if (!rows) return <PortalErrorState message="Unable to load billing records." onRetry={retry} />;
  return (
    <section aria-label={sections[section]} className="space-y-4">
      {rows.length ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {rows.slice(0, pageSize).map((row) => <RecordCard key={row.id} row={row} onDecision={onDecision} />)}
        </div>
      ) : (
        <PortalEmptyState icon={CreditCard} title="No records here" description={empty[section]} />
      )}
      {(page > 0 || rows.length > pageSize) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button className={button} disabled={!page} onClick={() => navigate(page - 1)}>Newer</button>
          <span className="text-sm">Page {page + 1}</span>
          <button className={button} disabled={rows.length <= pageSize} onClick={() => navigate(page + 1)}>Older</button>
        </div>
      )}
    </section>
  );
}

function Billing({ uid }: { uid: string }) {
  const [section, setSection] = useState<Section>(() => new URLSearchParams(location.search).get('tab') === 'invoices' ? 'invoices' : 'quotes');
  const [page, setPage] = useState(0);
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);
  const refresh = () => setRevision((n) => n + 1);
  return (
    <div className="space-y-6 text-[#10222E] dark:text-[#F4EFE6]">
      <PortalPageHeader
        eyebrow="Quotes & Billing"
        title="Payments"
        description="Review your quotes, invoices and recorded payments. Contact your coordinator with billing questions."
        action={<button className={button} onClick={refresh}><RefreshCw size={16} />Refresh</button>}
      />
      <div role="group" aria-label="Billing records" className="flex flex-wrap gap-2">
        {(Object.keys(sections) as Section[]).map((key) => (
          <button key={key} aria-pressed={section === key} onClick={() => {
            setNotice('');
            setSection(key);
            setPage(0);
          }}
            className={button + ' aria-pressed:bg-[#1F5E5B] aria-pressed:text-white'}>
            {sections[key]}
          </button>
        ))}
        {localPayments && <Link className={button} to="/portal/client/payments/stripe">Test payments</Link>}
      </div>
      {notice && <p role="status" className="rounded-xl bg-teal-500/10 p-4">{notice}</p>}
      <Records onDecision={message => { setNotice(message); refresh(); }} key={[section, page, revision].join('/')} uid={uid} section={section}
        page={page} retry={refresh} navigate={setPage} />
    </div>
  );
}

export function ClientPaymentsPage() {
  const { session } = useAuth();
  const { pathname, search } = useLocation();
  const uid = session?.user.id;
  if (uid && localPayments && pathname.startsWith('/portal/client/payments/') && pathname !== '/portal/client/payments/') {
    return <StripeReview key={uid + pathname + search} />;
  }
  if (uid && import.meta.env.DEV && import.meta.env.VITE_BILLING_REVIEW === 'true') {
    return <BillingReview key={uid} />;
  }
  return uid ? <Billing key={uid} uid={uid} /> : null;
}
