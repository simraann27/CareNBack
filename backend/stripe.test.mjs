import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { request } from 'node:http';
import { gateway } from './services/stripe.mjs';
import { payments, supabaseReader } from './services/testPayments.mjs';
import { server } from './stripe-local.mjs';

const origin = 'http://127.0.0.1:5211';
const owner = randomUUID();
const invoice = { id: randomUUID(), client_profile_id: owner, status: 'partially_paid',
  invoice_number: 'TEST-123', currency: 'USD', agency_fee_amount_cents: 6000,
  amount_paid_cents: 1000, third_party_amount_cents: 0 };
const client = { id: owner, admin: false, invoice: async () => invoice };
const admin = { id: randomUUID(), admin: true };
const env = { STRIPE_MODE: 'test', STRIPE_TEST_SECRET_KEY: 'sk_test_fixture', STRIPE_TEST_WEBHOOK_SECRET: 'whsec_fixture' };
function ledger(t, stripe = gateway({})) {
  const pay = payments(':memory:', stripe);
  t.after(() => pay.close());
  return (user, action, input = {}) => pay.handle(user, action, input, origin);
}

test('simulator isolates clients, calculates the balance and makes success terminal', async t => {
  const call = ledger(t);
  const checkout = () => call(client, 'checkout', { invoice: invoice.id, amount: 1 });
  const [{ url }, next] = await Promise.all([checkout(), checkout()]);
  assert.equal(next.url, url);
  const attempt = new URL(url, origin).searchParams.get('attempt');
  const other = { ...client, id: randomUUID() };
  assert.deepEqual((await call(other, 'history')).rows, []);
  await assert.rejects(call(other, 'sync', {attempt}), {status:404});
  await assert.rejects(call(admin, 'simulate', {attempt, outcome:'paid'}), {status:403});
  assert.equal((await call(client, 'sync', {attempt})).state, 'pending');
  for (const outcome of ['paid','paid','failed']) {
    assert.equal((await call(client, 'simulate', {attempt, outcome})).state, 'paid');
  }
  const {rows} = await call(admin, 'history');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].amount, 5000);
  assert.equal(rows[0].receipt, 'TEST-' + attempt);
  assert.deepEqual(rows, (await call(client, 'history')).rows);
  await assert.rejects(checkout(), {status:409});
});

test('failed and cancelled tests can retry, ineligible invoices cannot', async t => {
  const call = ledger(t);
  for (const outcome of ['failed','cancelled']) {
    const {url} = await call(client, 'checkout');
    const attempt = new URL(url,origin).searchParams.get('attempt');
    assert.equal((await call(client,'simulate',{attempt,outcome})).state, outcome);
  }
  for (const fields of [{status:'void'}, {status:'paid'}, {currency:'INR'}, {third_party_amount_cents:5},
    {amount_paid_cents:6000}, {agency_fee_amount_cents:1001}]) {
    await assert.rejects(call({...client, invoice:async()=>({...invoice,...fields})}, 'checkout'), {status:409});
  }
});

test('live credentials, unsupported mode and incomplete test configuration are blocked', () => {
  for (const bad of [{STRIPE_MODE:'live'}, {...env,STRIPE_TEST_SECRET_KEY:'sk_live_fixture'},
    {...env,STRIPE_TEST_WEBHOOK_SECRET:''}]) assert.throws(() => gateway(bad));
});

test('Stripe API contract, signed raw events, duplicate handling and reconciliation', async t => {
  let session;
  const stripe = gateway(env, async (url, options) => {
    if (options.method === 'POST') {
      assert.equal(url,'https://api.stripe.com/v1/checkout/sessions');
      const body = options.body;
      const ref = body.get('client_reference_id');
      assert.equal(ref, options.headers['Idempotency-Key']);
      assert.equal(body.get('line_items[0][price_data][unit_amount]'),'5000');
      assert.equal(body.get('success_url'),origin + '/portal/client/payments/success?attempt=' + ref);
      assert.ok(!body.toString().includes(owner));
      session = { id:'cs_test_' + ref.replaceAll('-',''), livemode:false, client_reference_id:ref, mode:'payment',
        currency:'usd',amount_total:5000,status:'open',payment_status:'unpaid',url:'https://checkout.stripe.com/c/pay/cs_test_abc' };
    } else assert.match(url, /^https:\/\/api\.stripe\.com\/v1\/checkout\/sessions\/cs_test_[a-f0-9]+$/);
    return Response.json(session);
  });
  const pay = payments(':memory:', stripe);
  t.after(() => pay.close());
  const call = (action, input = {}) => pay.handle(client,action,input,origin);
  await call('checkout');
  const attempt = session.client_reference_id;
  await assert.rejects(call('simulate',{attempt,outcome:'paid'}), {status:403});
  assert.equal((await call('sync',{attempt})).state,'pending');
  session = {...session,status:'complete',payment_status:'paid'};
  function event(changes = {}, age = 0, tamper = false) {
    const time = Math.floor(Date.now()/1000) - age;
    const raw = JSON.stringify({type:'checkout.session.completed',livemode:false,data:{object:{...session,...changes}}});
    const sig = createHmac('sha256',env.STRIPE_TEST_WEBHOOK_SECRET).update(time+'.'+raw).digest('hex');
    pay.webhook(Buffer.from(raw + (tamper ? ' ' : '')), 't='+time+',v1='+sig);
  }
  for (const changes of [{amount_total:1},{currency:'eur'},{id:'cs_test_other'},{livemode:true}]) {
    assert.throws(()=>event(changes));
  }
  assert.throws(()=>event({},360));
  assert.throws(()=>event({},0,true));
  assert.equal((await call('history')).rows[0].state,'pending');
  event();
  event();
  assert.equal((await call('history')).rows[0].state,'paid');
  assert.equal((await call('history')).rows.length,1);
  const other = payments(':memory:',stripe);
  t.after(() => other.close());
  await other.handle(client,'checkout',{},origin);
  const open = {attempt:session.client_reference_id};
  session.status = 'expired';
  assert.equal((await other.handle(admin,'sync',open)).state, 'expired');
  await other.handle(client,'checkout',{},origin);
  const retried = {attempt:session.client_reference_id};
  assert.notEqual(retried.attempt, open.attempt);
  const actual = session.id;
  session.id = 'cs_test_wrong';
  await assert.rejects(other.handle(admin,'sync',retried));
  session = {...session, id:actual, status:'complete', payment_status:'paid'};
  assert.equal((await other.handle(admin,'sync',retried)).state,'paid');
  assert.equal((await other.handle(client,'history',retried)).rows.length,1);
});

test('HTTP origin, authentication, role checks and Supabase read-only requests', async t => {
  const pay = payments(':memory:',gateway({}));
  const auth = supabaseReader({VITE_SUPABASE_URL:'https://fixture.invalid',VITE_SUPABASE_PUBLISHABLE_KEY:'fixture'},
    async (url,options) => {
      assert.ok(!options.method || options.method === 'GET');
      assert.equal(options.headers.authorization,'Bearer fixture');
      if (url.endsWith('/auth/v1/user')) return Response.json({id:owner});
      if (url.includes('/admin_staff?')) return Response.json([]);
      if (url.includes('/invoices?')) {
        assert.ok(url.includes('client_profile_id=eq.'+owner));
        return Response.json([{...invoice,client_profile_id:randomUUID()}]);
      }
      return Response.json([{}]);
    });
  const api = server(pay,auth).listen(0,'127.0.0.1');
  await once(api,'listening');
  t.after(() => {api.close();pay.close();});
  const post = (action,site=origin,token='Bearer fixture') => new Promise((resolve,reject) => {
    const req = request({host:'127.0.0.1',port:api.address().port,path:'/api/stripe/'+action,method:'POST',
      headers:{host:'127.0.0.1:5230',origin:site,authorization:token,'Content-Type':'application/json'}},res=>{
      res.resume();
      resolve(res.statusCode);
    });
    req.on('error',reject);
    req.end(JSON.stringify({invoice:invoice.id}));
  });
  assert.equal(await post('history','https://outside.invalid'),403);
  assert.equal(await post('history',origin,''),401);
  assert.equal(await post('history','http://127.0.0.1:5212'),403);
  assert.equal(await post('history'),200);
  assert.equal(await post('checkout'),404);
  assert.equal(await post('webhook'),404);
  assert.equal(await post('anything'),404);
});
