import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { supabase } from '@/lib/supabase';
import './billingReview.css';

type Line = { label: string; bucket: string; quantity: number; amount: number };
type Quote = {
  id: string; quote_number: string; version: number; valid_until: string | null;
  fee: number; estimate: number; status: string; paid: number; invoice_id: string;
  invoice_status: string;
  offer: { revision: string; caseNumber: string; items: Line[]; invoice: string | null;
    reason: string | null; decided: string | null; expired: boolean };
  payments: { amount: number; status: string; receipt: string | null; at: string }[] | null;
};
type Command = { action: string; [key: string]: unknown };
type Run = (input: Command) => Promise<boolean>;
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const price = (cents: number) => usd.format(cents / 100);
const cents = (value: FormDataEntryValue | null) => Math.round(Number(value) * 100);
const readable = (status: string) => status.replaceAll('_', ' ');

function Composer({ run }: { run: Run }) {
  const [cases, setCases] = useState<{id: string; case_number: string}[]>();
  const [failed, setFailed] = useState(false);
  const [lines, setLines] = useState([0]);
  const sequence = useRef(0);
  useEffect(() => {
    const controller = new AbortController();
    void supabase.from('cases').select('id,case_number').order('updated_at', { ascending: false })
      .abortSignal(controller.signal).then(({ data, error }) => {
        if (controller.signal.aborted) return;
        if (error) setFailed(true);
        else setCases(data ?? []);
      });
    return () => controller.abort();
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await run({ action: 'share', caseId: form.get('case'), version: Number(form.get('version')),
      validUntil: form.get('until'), lines: lines.map(id => ({
        label: form.get('label' + id), bucket: form.get('bucket' + id),
        quantity: Number(form.get('qty' + id)), cents: cents(form.get('price' + id)),
      })) });
  }
  if (failed) return <p role="alert">Could not load case numbers. Close and reopen this form to retry.</p>;
  if (!cases) return <p>Loading cases…</p>;
  if (!cases.length) return <p>No existing client cases are available.</p>;
  return <form onSubmit={submit} className="br-card">
    <h2>New quote</h2>
    <div className="br-line">
      <label>Client case<select name="case" required>
        <option value="">Choose case number</option>
        {cases.map(c => <option key={c.id} value={c.id}>{c.case_number}</option>)}
      </select></label>
      <label>Version<input type="number" name="version" min="1" required defaultValue="1" /></label>
      <label>Valid through (UTC)<input type="date" name="until" /></label>
    </div>
    {lines.map(id => <div key={id} className="br-line">
      <label>Item<input name={'label'+id} required maxLength={200} /></label>
      <label>Category<select name={'bucket'+id}>
        <option value="agency_fee">Agency fee</option>
        <option value="third_party_estimate">Third-party estimate</option>
      </select></label>
      <label>Qty<input type="number" name={'qty'+id} min="1" max="1000" required defaultValue="1" /></label>
      <label>Unit price (USD)<input type="number" name={'price'+id} min="0" step="0.01" required /></label>
      {lines.length > 1 && <button type="button" onClick={() => setLines(lines.filter(x => x !== id))}>Remove</button>}
    </div>)}
    <small>Include a positive agency fee. Estimates are informational. Use test descriptions only.</small>
    <div className="br-row">
      <button type="button" disabled={lines.length >= 50} onClick={() => setLines([...lines, ++sequence.current])}>+ Add item</button>
      <button className="br-primary">Share in local portal</button>
    </div>
  </form>;
}

function Decision({ quote: q, run }: { quote: Quote; run: Run }) {
  const [choice, setChoice] = useState('');
  if (!choice) return <div className="br-row">
    <button className="br-primary" onClick={() => setChoice('accepted')}>Review approval</button>
    <button onClick={() => setChoice('rejected')}>Reject quote</button>
  </div>;
  const accept = choice === 'accepted';
  return <form onSubmit={event => {
    event.preventDefault();
    const reason = new FormData(event.currentTarget).get('reason');
    void run({ action: 'decide', choice, reason, id: q.id, revision: q.offer.revision });
  }}>
    <p>{accept ? 'Approve ' + q.quote_number + ' v' + q.version + ' and generate an agency invoice for ' + price(q.fee) + '? No payment will be taken.'
      : 'Reject this version? No invoice will be created.'}</p>
    {!accept && <label>Reason (optional, visible to admin)<textarea name="reason" maxLength={500} /></label>}
    <div className="br-row">
      <button className="br-primary">{accept ? 'Approve and issue invoice' : 'Confirm rejection'}</button>
      <button type="button" onClick={() => setChoice('')}>Cancel</button>
    </div>
  </form>;
}

function Invoice({ quote: q, admin, run }: { quote: Quote; admin: boolean; run: Run }) {
  const balance = q.fee - q.paid;
  return <section className="br-invoice">
    <div className="br-row"><h3>Invoice {q.offer.invoice}</h3><b>{readable(q.invoice_status)}</b></div>
    <div className="br-row"><span>Simulated payments · {price(q.paid)}</span><strong>Balance {price(balance)}</strong></div>
    {q.payments?.map((p, index) => <div key={index} className="br-row">
      <small>{new Date(p.at).toLocaleString()} · {p.receipt || 'No receipt'}</small>
      <span>{p.status} · {price(p.amount)}</span>
    </div>)}
    {admin && balance > 0 && <form className="br-line" key={balance} onSubmit={event => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      void run({ action: 'simulate', id: q.invoice_id, previous: q.paid,
        cents: cents(form.get('amount')), status: form.get('outcome') });
    }}>
      <label>Test amount (USD)<input name="amount" type="number" step="0.01" min="0.01"
        max={(balance/100).toFixed(2)} defaultValue={(balance/100).toFixed(2)} required /></label>
      <label>Outcome<select name="outcome"><option value="succeeded">Success</option><option value="failed">Failure</option></select></label>
      <button>Simulate payment</button>
    </form>}
  </section>;
}

export function BillingReview({ admin = false, invoicesOnly = false }: { admin?: boolean; invoicesOnly?: boolean }) {
  const [quotes, setQuotes] = useState<Quote[]>();
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const active = useRef<AbortController | null>(null);
  const run = useCallback(async (input: Command) => {
    if (active.current) return false;
    const request = new AbortController();
    active.current = request;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) throw Error();
      const response = await fetch('/__billing', {
        method: 'POST', signal: request.signal, redirect: 'error',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + data.session.access_token },
        body: JSON.stringify(input),
      });
      const result = await response.json();
      if (request.signal.aborted) return false;
      if (!response.ok || !Array.isArray(result)) {
        setError(result.message || 'Review unavailable.');
        return false;
      }
      setQuotes(result);
      if (input.action === 'share') {
        setCreating(false);
        setNotice('Quote shared in the local client portal.');
      } else if (input.action === 'simulate') setNotice('Payment simulation recorded.');
      else if (input.action === 'decide') setNotice(input.choice === 'accepted' ? 'Quote approved and invoice issued.' : 'Quote rejected.');
      return true;
    } catch {
      if (!request.signal.aborted) setError('Could not reach local billing. Refresh before retrying.');
      return false;
    } finally {
      if (active.current === request) {
        active.current = null;
        setBusy(false);
      }
    }
  }, []);
  useEffect(() => {
    const load = () => void run({ action: 'list' });
    load();
    window.addEventListener('focus', load);
    return () => {
      active.current?.abort();
      active.current = null;
      window.removeEventListener('focus', load);
    };
  }, [run]);
  const visible = quotes?.filter(q => !invoicesOnly || q.invoice_id);
  return <div className="billing-review">
    <div className="br-row">
      <h1>{invoicesOnly ? 'Payment tracking' : 'Quotes & invoices'}</h1>
      <button disabled={busy} onClick={() => void run({ action: 'list' })}>Refresh</button>
    </div>
    <p className="br-note">Local billing review · Records clear on server restart. No charges or messages.</p>
    {error && <p role="alert">{error}</p>}
    <div role="status">{notice || (busy ? 'Updating…' : '')}</div>
    <fieldset disabled={busy}>
      {admin && !invoicesOnly && <button className="br-primary" onClick={() => setCreating(!creating)}>
        {creating ? 'Close form' : 'Create quote'}
      </button>}
      {creating && <Composer run={run} />}
      {visible?.length === 0 && <p className="br-card">{invoicesOnly ? 'Invoices appear after client approval.' : 'No local quotes yet.'}</p>}
      {visible?.map(q => <article className="br-card" key={q.id}>
        <div className="br-row">
          <h2>{q.quote_number} · v{q.version}</h2>
          <b>{q.status === 'pending' && q.offer.expired ? 'Expired' : readable(q.status)}</b>
        </div>
        <small>Case {q.offer.caseNumber}{q.valid_until && ' · Valid through ' + q.valid_until + ' UTC'}</small>
        {q.offer.items.map((line,i) => <div key={i} className="br-row">
          <span>{line.quantity} × {line.label}<small> · {line.bucket === 'agency_fee' ? 'Agency fee' : 'Estimate'}</small></span>
          <span>{price(line.amount)}</span>
        </div>)}
        <div className="br-row"><span>Third-party estimates (excluded from invoice)</span>{price(q.estimate)}</div>
        <div className="br-row"><strong>Agency fee</strong><strong>{price(q.fee)}</strong></div>
        {q.offer.decided && <small>Client decision · {new Date(q.offer.decided).toLocaleString()}</small>}
        {q.offer.reason && <p>Client feedback · {q.offer.reason}</p>}
        {!admin && q.status==='pending' && !q.offer.expired && <Decision quote={q} run={run} />}
        {q.invoice_id && <Invoice quote={q} admin={admin} run={run} />}
      </article>)}
    </fieldset>
  </div>;
}
