import { test, expect } from '@playwright/test';
import { payments } from '../../backend/services/testPayments.mjs';
import { gateway } from '../../backend/services/stripe.mjs';

// Isolated contexts and fixture servers only. Neither the review API nor hosted Auth is contacted.
for (const width of [360, 1280]) {
  test('Client checkout and admin test history at ' + width, async ({page}) => {
    const pay = payments(':memory:', gateway({}));
    const invoice = { id:'fixture', invoice_number:'INV-EXAMPLE', currency:'USD', status:'issued',
      issued_at:'2026-12-01', agency_fee_amount_cents:5800, amount_paid_cents:0,
      third_party_amount_cents:0, deposit_required_cents:0 };
    await page.setViewportSize({width,height:840});
    await page.addInitScript(() => {
      const admin = location.port === '5212';
      localStorage.setItem(admin ? 'care-and-back-admin-auth' : 'sb-fixture-auth-token',
        JSON.stringify({access_token:'fixture',refresh_token:'fixture',expires_at:Date.now()/1000+3600,
          user:{id:'fixture',email:'fixture@example.invalid',user_metadata:{}}}));
    });
    await page.route('**/*',async route => {
      const req = route.request(), url = new URL(req.url());
      const admin = new URL(page.url()).port === '5212';
      if (url.hostname === 'fixture.supabase.invalid') {
        const key = url.pathname.split('/').pop();
        const json = key === 'user_roles' ? [{role:admin?'agency_admin':'client'}] : key === 'invoices' ? [invoice] : [];
        return route.fulfill({json,headers:{'access-control-allow-origin':'*'}});
      }
      if (url.hostname !== '127.0.0.1') return route.abort();
      if (url.port === '5230') {
        const action = url.pathname.split('/').pop();
        const json = await pay.handle({id:'fixture',admin,invoice:async()=>invoice},action,req.postDataJSON());
        return route.fulfill({json,headers:{'access-control-allow-origin':'*'}});
      }
      if (!['5211','5212'].includes(url.port)) return route.abort();
      url.port = url.port === '5211' ? '5271' : '5272';
      return route.fulfill({response:await route.fetch({url:url.href})});
    });
    const fits = async () => expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    try {
      const base = 'http://127.0.0.1:5211/portal/client/payments';
      await page.goto(base+'?tab=invoices');
      await page.getByRole('button',{name:/Test checkout/}).click();
      await expect(page.getByText('Test pending')).toBeVisible();
      await fits();
      await page.goto(page.url().replace('/checkout?', '/success?'));
      await expect(page.getByText('Test pending')).toBeVisible();
      await page.getByRole('button',{name:'Simulate success'}).click();
      await expect(page.getByText(/Test receipt/)).toBeVisible();
      await fits();
      await page.goto('http://127.0.0.1:5212/payments/stripe');
      await expect(page.getByText('Test paid')).toBeVisible();
      await expect(page.getByText(/INV-EXAMPLE/)).toBeVisible();
      await expect(page.getByText('Simulate success')).toHaveCount(0);
      await fits();
    } finally {pay.close();}
  });
}
