import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '@/lib/supabase';

type Offer = {
  revision: string;
  items: { label: string; bucket: string; quantity: number; amount: number }[];
  caseNumber: string;
  terms: string | null;
  expired: boolean;
  decision: 'accepted' | 'rejected' | null;
  decided: string | null;
  reason: string | null;
  invoice: string | null;
};
type Props = {
  quote: { id: string; quote_number: string; version: number; currency: string; agency_fee_total_cents: number };
  onDecision?: (message: string) => void;
};
const button = 'rounded-xl border border-current/25 px-4 py-2 font-medium disabled:opacity-50';
const primary = button + ' bg-[#1F5E5B] text-white';

export function QuoteOffer({ quote, onDecision }: Props) {
  const [open, setOpen] = useState(!onDecision);
  const [offer, setOffer] = useState<Offer>();
  const [choice, choose] = useState<Offer['decision']>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    async function load() {
      const { data, error } = await supabase.rpc('review_quote', { _quote: quote.id })
        .abortSignal(controller.signal);
      if (controller.signal.aborted) return;
      if (error || !data) setError('Unable to load this quote. Refresh before continuing.');
      else setOffer(data);
    }
    void load();
    return () => controller.abort();
  }, [quote.id, open, retry]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!onDecision || !choice || !offer || saving) return;
    const reason = new FormData(event.currentTarget).get('reason');
    setSaving(true);
    const { data, error } = await supabase.rpc('review_quote', {
      _quote: quote.id, _revision: offer.revision, _choice: choice, _reason: reason,
    });
    setSaving(false);
    if (error || !data) {
      setOffer(undefined);
      choose(null);
      setError('Could not confirm the result. Reload the quote to check its status before retrying.');
      return;
    }
    onDecision(data.invoice ? 'Approved. Invoice ' + data.invoice + ' is available under Invoices.' : 'Quote rejected.');
  }

  const format = new Intl.NumberFormat('en-US', { style: 'currency', currency: quote.currency });
  const fee = format.format(quote.agency_fee_total_cents / 100);
  if (!open) return <button type="button" className={button} onClick={() => setOpen(true)}>Review quote</button>;
  if (error) return <div role="alert">{error} <button className="underline" onClick={() => {
    setError('');
    setRetry(n => n + 1);
  }}>Reload quote</button></div>;
  if (!offer) return <p role="status">Loading quote…</p>;
  return (
    <section className="space-y-3 border-t border-current/15 pt-4 text-sm [overflow-wrap:anywhere]">
      <strong>Case {offer.caseNumber}</strong>
      {offer.items.map((line, index) => (
        <div key={index} className="flex flex-wrap justify-between gap-2">
          <span>{line.quantity} × {line.label} · {line.bucket === 'agency_fee' ? 'Agency fee' : 'Estimate'}</span>
          <span className="tabular-nums">{format.format(line.amount / 100)}</span>
        </div>
      ))}
      {offer.terms && <p className="whitespace-pre-wrap">{offer.terms}</p>}
      <p>Approval creates an invoice for {fee} in agency fees. Third-party estimates are excluded.</p>
      {offer.decision ? (
        <div role="status" className="space-y-1">
          <strong>Client {offer.decision}{offer.decided && ' · ' + new Date(offer.decided).toLocaleString()}</strong>
          {offer.reason && <p className="whitespace-pre-wrap">Feedback · {offer.reason}</p>}
          {offer.invoice && <p>Invoice {offer.invoice}</p>}
        </div>
      ) : offer.expired ? <p>Expired. A new quote is required.</p> : !onDecision ? (
        <p>Awaiting client decision</p>
      ) : !choice ? (
        <div className="flex flex-wrap gap-2">
          <button className={primary} onClick={() => choose('accepted')}>Review approval</button>
          <button className={button} onClick={() => choose('rejected')}>Reject quote</button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          {choice === 'accepted' ? (
            <p>Approve {quote.quote_number} v{quote.version} and issue a {fee} invoice? No payment will be taken.</p>
          ) : (
            <label>Reason for rejection (optional, visible to the agency)
              <textarea name="reason" maxLength={500} className="mt-2 w-full rounded-xl border bg-transparent p-3" />
            </label>
          )}
          <div className="flex flex-wrap gap-2">
            <button className={primary} disabled={saving}>
              {saving ? 'Saving…' : choice === 'accepted' ? 'Approve and issue invoice' : 'Confirm rejection'}
            </button>
            <button className={button} type="button" disabled={saving} onClick={() => choose(null)}>Cancel</button>
          </div>
        </form>
      )}
    </section>
  );
}
