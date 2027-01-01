import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { check } from './stripe.mjs';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function balance(inv) {
  const amount = inv.agency_fee_amount_cents - inv.amount_paid_cents;
  check(['issued','partially_paid','overdue'].includes(inv.status) && inv.currency === 'USD'
    && inv.third_party_amount_cents === 0 && Number.isSafeInteger(amount) && amount >= 50 && amount <= 99999999,
    409, 'This invoice has no eligible USD agency balance.');
  return amount;
}

export function supabaseReader(env, send = fetch) {
  const base = new URL(env.VITE_SUPABASE_URL);
  check(base.protocol === 'https:' && env.VITE_SUPABASE_PUBLISHABLE_KEY);
  return async (authorization, admin) => {
    check(/^Bearer [^\s]+$/.test(authorization || ''), 401, 'Sign in to continue.');
    async function read(path) {
      const response = await send(base.origin + path, {
        headers: { authorization, apikey: env.VITE_SUPABASE_PUBLISHABLE_KEY },
        redirect: 'error', signal: AbortSignal.timeout(10000),
      });
      check(response.ok, response.status === 401 ? 401 : 403, 'Could not verify billing access.');
      return response.json();
    }
    const { id } = await read('/auth/v1/user');
    check(uuid.test(id), 403);
    const checks = [
      'profiles?select=id&id=eq.' + id + '&account_status=eq.active',
      'user_roles?select=role&profile_id=eq.' + id + '&role=eq.' + (admin ? 'agency_admin' : 'client'),
    ];
    if (admin) checks.push('admin_staff?select=profile_id&profile_id=eq.' + id +
      '&is_active=eq.true&staff_role=in.(agency_admin,super_admin)');
    const rows = await Promise.all(checks.map(q => read('/rest/v1/' + q)));
    check(rows.every(r => r.length === 1), 403, 'Billing access required.');
    return { id, admin, async invoice(invoiceId) {
      check(uuid.test(invoiceId));
      const [inv] = await read('/rest/v1/invoices?select=id,client_profile_id,invoice_number,status,currency,' +
        'agency_fee_amount_cents,amount_paid_cents,third_party_amount_cents&id=eq.' + invoiceId +
        '&client_profile_id=eq.' + id);
      check(inv && inv.client_profile_id === id, 404, 'Invoice unavailable.');
      return inv;
    } };
  };
}

// Separate files per Supabase project and gateway mode. No customer or card details.
export function payments(file, gateway) {
  const db = new DatabaseSync(file);
  db.exec(`CREATE TABLE IF NOT EXISTS attempts (
    id TEXT PRIMARY KEY, owner TEXT NOT NULL, invoice TEXT NOT NULL, number TEXT NOT NULL,
    amount INTEGER NOT NULL, state TEXT NOT NULL DEFAULT 'pending', session TEXT UNIQUE,
    created TEXT NOT NULL, receipt TEXT UNIQUE
  );
  CREATE UNIQUE INDEX IF NOT EXISTS open_attempt ON attempts(invoice) WHERE state IN ('pending','paid');
  CREATE INDEX IF NOT EXISTS history ON attempts(owner, created DESC);`);
  const byId = id => db.prepare('SELECT * FROM attempts WHERE id=?').get(id);
  function finish(row, state) {
    const receipt = state === 'paid' ? 'TEST-' + row.id : null;
    db.prepare("UPDATE attempts SET state=?,receipt=? WHERE id=? AND state='pending'").run(state, receipt, row.id);
  }
  function accept(session) {
    check(session?.livemode === false && session.mode === 'payment' && uuid.test(session.client_reference_id));
    const row = byId(session.client_reference_id);
    check(row && row.session === session.id && session.currency === 'usd' && row.amount === session.amount_total);
    if (session.payment_status === 'paid' && session.status === 'complete') finish(row, 'paid');
    else if (session.status === 'expired') finish(row, 'expired');
  }
  return {
    close: () => db.close(),
    webhook(raw, signature) {
      const event = gateway.verify(raw, signature);
      if (['checkout.session.completed', 'checkout.session.expired'].includes(event.type)) accept(event.data.object);
      return { received: true };
    },
    async handle(user, action, input, origin) {
      const { mode } = gateway;
      if (action === 'history') {
        const fields = 'SELECT id,invoice,number,amount,state,created,receipt FROM attempts';
        if (input.attempt) {
          check(uuid.test(input.attempt) && !user.admin);
          return { mode, rows: db.prepare(fields + ' WHERE owner=? AND id=?').all(user.id, input.attempt) };
        }
        const rows = user.admin ? db.prepare(fields + ' ORDER BY created DESC LIMIT 100').all()
          : db.prepare(fields + ' WHERE owner=? ORDER BY created DESC LIMIT 100').all(user.id);
        return { mode, rows };
      }
      if (action === 'checkout') {
        check(!user.admin, 403);
        const inv = await user.invoice(input.invoice);
        const amount = balance(inv);
        db.prepare('INSERT OR IGNORE INTO attempts(id,owner,invoice,number,amount,created) VALUES (?,?,?,?,?,?)')
          .run(randomUUID(), user.id, inv.id, inv.invoice_number, amount, new Date().toISOString());
        const row = db.prepare("SELECT * FROM attempts WHERE invoice=? AND state IN ('pending','paid')").get(inv.id);
        check(row.owner === user.id && row.amount === amount && row.state === 'pending', 409,
          'Test already completed or balance changed. Refresh payment history.');
        if (mode === 'simulator') return { url: '/portal/client/payments/checkout?attempt=' + row.id };
        const session = row.session ? await gateway.retrieve(row.session) : await gateway.create(row.id, amount, origin);
        db.prepare('UPDATE attempts SET session=? WHERE id=? AND session IS NULL').run(session.id, row.id);
        accept(session);
        check(session.status === 'open' && session.url && new URL(session.url).origin === 'https://checkout.stripe.com',
          409, 'Checkout closed. Refresh to see the latest status.');
        return { url: session.url };
      }
      check(uuid.test(input.attempt));
      const row = byId(input.attempt);
      check(row && (user.admin || user.id === row.owner), 404, 'Test transaction unavailable.');
      if (action === 'simulate') {
        check(mode === 'simulator' && !user.admin && ['paid','failed','cancelled'].includes(input.outcome), 403);
        if (row.state === 'pending' && input.outcome === 'paid') {
          const inv = await user.invoice(row.invoice);
          check(balance(inv) === row.amount,
            409, 'Invoice changed. Cancel this test and start again.');
        }
        finish(row, input.outcome);
      } else {
        check(action === 'sync');
        if (row.session && row.state === 'pending') accept(await gateway.retrieve(row.session));
      }
      return { state: byId(row.id).state };
    },
  };
}
