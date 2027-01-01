import { createHmac, timingSafeEqual } from 'node:crypto';

export function check(condition, status = 400, message = 'Invalid payment request.') {
  if (!condition) throw Object.assign(new Error(message), { status });
}

export function gateway(env, send = fetch) {
  const key = env.STRIPE_TEST_SECRET_KEY;
  const signing = env.STRIPE_TEST_WEBHOOK_SECRET;
  const mode = env.STRIPE_MODE || 'simulator';
  check(mode === 'simulator' || (mode === 'test' && /^sk_test_[a-zA-Z0-9]+$/.test(key)
    && /^whsec_[a-zA-Z0-9]+$/.test(signing)), 503, 'Use simulator or configure Stripe test credentials.');

  async function stripe(path, params, id) {
    check(mode === 'test');
    const result = await send('https://api.stripe.com/v1/checkout/sessions' + path, {
      method: params ? 'POST' : 'GET', redirect: 'error', signal: AbortSignal.timeout(12000),
      headers: { Authorization: 'Bearer ' + key, ...(id && { 'Idempotency-Key': id }) },
      body: params && new URLSearchParams(params),
    });
    check(result.ok, 502, 'Stripe test request failed. Check your test credentials or retry.');
    const session = await result.json();
    check(session.livemode === false && /^cs_test_[a-zA-Z0-9]+$/.test(session.id), 502);
    return session;
  }

  return {
    mode,
    async create(id, amount, origin) {
      const base = origin + '/portal/client/payments/';
      const session = await stripe('', {
        mode: 'payment', 'payment_method_types[0]': 'card', client_reference_id: id,
        'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'usd',
        'line_items[0][price_data][unit_amount]': String(amount),
        'line_items[0][price_data][product_data][name]': 'Agency coordination fee (test)',
        success_url: base + 'success?attempt=' + id,
        cancel_url: base + 'cancel?attempt=' + id,
      }, id);
      check(session.url && new URL(session.url).origin === 'https://checkout.stripe.com', 502);
      return session;
    },
    retrieve: session => stripe('/' + encodeURIComponent(session)),
    verify(raw, signature = '') {
      check(mode === 'test', 404);
      const parts = signature.split(',');
      const time = parts.find(p => p.startsWith('t='))?.slice(2);
      check(/^\d+$/.test(time) && Math.abs(Date.now() / 1000 - Number(time)) <= 300);
      const expected = createHmac('sha256', signing).update(time + '.').update(raw).digest();
      check(parts.some(p => /^v1=[0-9a-f]{64}$/.test(p) &&
        timingSafeEqual(expected, Buffer.from(p.slice(3), 'hex'))));
      const event = JSON.parse(raw);
      check(event.livemode === false);
      return event;
    },
  };
}
