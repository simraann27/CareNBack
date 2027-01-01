import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import './stripeReview.css';

type Attempt = {
  id: string; number: string; amount: number; state: string; created: string; receipt: string | null;
};
type History = { mode: 'simulator' | 'test'; rows: Attempt[] };
const base = '/portal/client/payments';
const money = (amount: number) => (amount / 100).toLocaleString('en-US', {style:'currency',currency:'USD'});
const offline = 'Local payment server unavailable. Retry after starting the test API.';
export const localPayments = import.meta.env.DEV && /^http:\/\/127\.0\.0\.1:521[12]$/.test(location.origin);

async function api<T>(action: string, body: object = {}): Promise<T> {
  if (!localPayments) throw Error(offline);
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw Error('Sign in again to use test payments.');
  const response = await fetch('http://127.0.0.1:5230/api/stripe/' + action, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(30000),
    headers: { Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => { throw Error(offline); });
  const data = await response.json();
  if (!response.ok) throw Error(data.message || offline);
  return data;
}

export function CheckoutButton({ invoice, amount }: { invoice: string; amount: number }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function start() {
    setBusy(true);
    setError('');
    try {
      const { url } = await api<{ url: string }>('checkout', { invoice });
      const target = new URL(url, location.origin);
      if (target.origin !== location.origin && target.origin !== 'https://checkout.stripe.com') throw Error(offline);
      location.assign(target.href);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return <div className="stripe-review">
    <button disabled={busy} onClick={start}>{busy ? 'Opening…' : 'Test checkout · ' + money(amount)}</button>
    <small>Agency balance only. No real charge or invoice change.</small>
    {error && <p role="alert">{error}</p>}
  </div>;
}

export function StripeReview({ admin = false }: { admin?: boolean }) {
  const [history, setHistory] = useState<History>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const attempt = admin ? null : new URLSearchParams(location.search).get('attempt');
  const cancelled = location.pathname === base + '/cancel';
  const refresh = useCallback(async (id: string | null = attempt, outcome?: string) => {
    setError('');
    setBusy(true);
    try {
      if (id) await api(outcome ? 'simulate' : 'sync', { attempt: id, outcome });
      setHistory(await api<History>('history', { attempt }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }, [attempt]);
  useEffect(() => {
    void refresh();
    const reload = () => void refresh();
    window.addEventListener('focus', reload);
    return () => window.removeEventListener('focus', reload);
  }, [refresh]);
  const rows = history?.rows.filter(row => !attempt || row.id === attempt);
  return <section className="stripe-review" aria-label="Test payments">
    <div className="stripe-line">
      <h2>{history?.mode === 'simulator' ? 'Local checkout simulator' : 'Stripe test payments'}</h2>
      <button disabled={busy} onClick={() => void refresh()}>{busy ? 'Checking…' : 'Refresh test status'}</button>
    </div>
    <p>Test only. These records do not change invoice balances.</p>
    {!attempt && <small>Most recent 100 test transactions</small>}
    {cancelled && <p>Checkout closed. You can return to your invoices to try again.</p>}
    {error && <p role="alert">{error}</p>}
    {rows?.length === 0 && <p>{attempt ? 'Test transaction unavailable.' : 'No test transactions yet.'}</p>}
    <div aria-live="polite">
      {rows?.map(row => <article key={row.id}>
        <div className="stripe-line">
          <strong>{row.number} · {money(row.amount)}</strong>
          <b>Test {row.state}</b>
        </div>
        <small>{new Date(row.created).toLocaleString()}</small>
        {row.receipt && <p>Test receipt · {row.receipt}</p>}
        {row.state === 'pending' && (history?.mode === 'test'
          ? <button disabled={busy} onClick={() => void refresh(row.id)}>Check with Stripe</button>
          : !admin && <div className="stripe-line">
            <button disabled={busy} onClick={() => void refresh(row.id, 'paid')}>Simulate success</button>
            <button disabled={busy} onClick={() => void refresh(row.id, 'failed')}>Simulate failure</button>
            <button disabled={busy} onClick={() => void refresh(row.id, 'cancelled')}>Cancel test</button>
          </div>)}
      </article>)}
    </div>
    {!admin && <a href={base + '?tab=invoices'}>Back to invoices</a>}
    {admin && <a href="/payments">Back to payment records</a>}
  </section>;
}
