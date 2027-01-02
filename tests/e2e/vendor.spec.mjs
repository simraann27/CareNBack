import { test, expect } from '@playwright/test';
const category = { id: 'cat', name: 'Doctor', slug: 'doctor', is_active: true };
const profile = {
  id: 'vendor',
  business_name: 'Fixture Clinic',
  city_label: 'Delhi',
  published: false,
  contact_phone: '12345678',
  professional_details: {},
  categories: [category],
};
const booking = {
  id: '12345678-a',
  booking_type: 'doctor_appointment',
  status: 'pending_confirmation',
  timezone: 'Asia/Kolkata',
  scheduled_start: '2027-02-12T08:00:00Z',
  updated_at: '2026-12-10T12:00:00Z',
};
const summary = { bookings: 1, pending: 1, services: 0, messages: 0, unread: 1, documents: 0 };
async function fixture(page, admin = false, setup = false) {
  const calls = [];
  await page.addInitScript((admin) => {
    localStorage.setItem(
      admin ? 'care-and-back-admin-auth' : location.port === '5273' ? 'care-and-back-vendor-auth' : 'sb-fixture-auth-token',
      JSON.stringify({
        access_token: 'mock',
        refresh_token: 'mock',
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        user: { id: 'fixture', email: 'fixture@example.invalid', user_metadata: {} },
      }),
    );
  }, admin);
  await page.route('**/*', async (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (url.hostname === '127.0.0.1') return route.continue();
    if (url.hostname !== 'fixture.supabase.invalid') return route.abort();
    const key = url.pathname.split('/').pop();
    const body =
      req.method() === 'POST' && url.pathname.includes('/rpc/') ? req.postDataJSON() : {};
    calls.push({ key, body });
    let json = [];
    if (key === 'user_roles')
      json = admin ? [{ role: 'agency_admin' }] : [{ role: 'client' }, { role: 'provider' }];
    if (key === 'service_categories')
      json = [category, { ...category, id: 'hotel', name: 'Hotel', slug: 'hotel' }];
    if (key === 'provider_profiles' && admin)
      json = [
        {
          ...profile,
          approval_status: 'approved',
          owner_profile_id: 'test',
          created_at: '2026-12-20',
        },
      ];
    if (key === 'bookings')
      json = [
        {
          ...booking,
          provider_profile_id: profile.id,
          title: 'Test booking',
          response: { decision: 'reschedule', note: 'Change time' },
        },
      ];
    if (key === 'vendor_view')
      json = {
        profile,
        summary,
        items: ['overview', 'assignments', 'bookings'].includes(body._section)
          ? [booking]
          : body._section === 'profile'
            ? profile
            : [],
      };
    if (key === 'vendor_view' && body._ticket)
      json = {
        profile,
        summary: {
          ...summary,
          thread: { subject: 'Request', status: 'open', ticket_number: 'TEST' },
        },
        items: [
          { id: 'r', sender_type: 'staff', body: 'Agency reply', created_at: booking.updated_at },
        ],
      };
    if (key === 'vendor_view' && body._section === 'notifications')
      json.items = [
        {
          id: 'notice',
          subject: 'Booking update',
          body: 'Assigned',
          created_at: booking.updated_at,
        },
      ];
    if (setup && key === 'vendor_view') json = { setup: true };
    if (key === 'vendor_message') json = 'test-topic';
    if (url.pathname.includes('/storage/')) json = { Key: 'test' };
    return route.fulfill({ json, headers: { 'access-control-allow-origin': '*' } });
  });
  return calls;
}
async function fits(page) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(1);
}
test('Separate sign-in, grant refresh and revoked vendor access', async ({page}) => {
  const client = 'http://127.0.0.1:5271';
  const vendor = 'http://127.0.0.1:5273';
  const auth = { access_token:'fixture', token_type:'bearer', refresh_token:'fixture',
    expires_in:3600, expires_at:Math.floor(Date.now()/1000)+3600,
    user:{id:'fixture',email:'fixture@example.invalid',user_metadata:{}} };
  await page.addInitScript(({client,auth}) => {
    if (location.origin === client) localStorage.setItem('sb-fixture-auth-token',JSON.stringify(auth));
  }, {client,auth});
  let granted = false;
  let approved = false;
  let views = 0;
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if ([client,vendor].includes(url.origin)) return route.continue();
    if (url.hostname !== 'fixture.supabase.invalid') return route.abort();
    const table = url.pathname.split('/').pop();
    let json = [];
    if (table === 'token') json = auth;
    if (table === 'client_journey') json = {cases:[],inquiries:[],bookings:[],updates:[]};
    if (table === 'user_roles') json = granted ? [{role:'client'},{role:'provider'}] : [{role:'client'}];
    if (table === 'vendor_view') {
      views++;
      const hospital = {...category, name:'Hospital', slug:'hospital'};
      json = approved ? {profile:{...profile,categories:[hospital]},summary,items:[]} : {setup:true};
    }
    if (table === 'vendor_operations_page') json = {records:[],counts:{},statuses:['Scheduled','Checked in']};
    return route.fulfill({json,headers:{'access-control-allow-origin':'*'}});
  });
  await page.goto(client+'/portal/provider?access_token=ignore');
  await expect(page).toHaveURL(vendor+'/sign-in');
  await expect(page.getByRole('heading',{name:'Vendor sign in'})).toBeVisible();
  await page.getByLabel('Email address').fill('fixture@example.invalid');
  await page.locator('#login-password').fill('fixture');
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await expect(page.getByText(/does not have permission/)).toBeVisible();
  expect(views).toBe(0);
  granted = true;
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await expect(page.getByText('Vendor setup',{exact:true})).toBeVisible();
  await page.goto(client + '/portal');
  await expect(page).toHaveURL(client + '/portal/client');
  const switchPortal = page.getByRole('link',{name:'Vendor portal',exact:true});
  await expect(page.getByRole('navigation',{name:'Client portal navigation'}).first()).toBeAttached();
  await expect(switchPortal).toHaveCount(0);
  await page.goto(vendor+'/portal/provider');
  await expect(page.getByText('Vendor setup',{exact:true})).toBeVisible();
  approved = true;
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await expect(page.getByRole('navigation',{name:'Vendor workspace'})).toBeVisible();
  await expect(page.getByRole('heading',{level:1,name:'Appointments'})).toBeVisible();
  await expect(page.getByText('Vendor setup',{exact:true})).toHaveCount(0);
  granted = false;
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await expect(page.getByText(/does not have permission/)).toBeVisible();
  await expect(page.getByText('Vendor setup',{exact:true})).toHaveCount(0);
});
for (const width of [360, 768, 1440]) {
  test('Vendor workspace ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 880 });
    const calls = await fixture(page);
    await page.goto('http://127.0.0.1:5271/portal/provider');
    await expect(page).toHaveURL('http://127.0.0.1:5273/portal/provider');
    await expect(page.getByText('Upcoming assignments')).toBeVisible();
    await fits(page);
    const nav = page.getByRole('navigation', { name: 'Vendor workspace' });
    for (const [tab, label] of [
      ['Bookings', 'Appointment schedule'],
      ['Services', 'Service catalogue'],
      ['Business profile', 'Business and professional details'],
      ['Credentials', 'Private documents'],
      ['Messages', 'Agency inbox'],
      ['Notifications', 'Activity'],
    ]) {
      await nav.getByRole('link', { name: tab }).click();
      await expect(page.getByRole('heading', { name: label })).toBeVisible();
      if (tab === 'Bookings') {
        await page.getByText('Respond to agency').click();
        await page.getByText('Send response').click();
        await expect
          .poll(() => calls.find((c) => c.key === 'vendor_response')?.body._decision)
          .toBe('accept');
      }
      if (tab === 'Services') {
        await page.getByText('+ Add service').click();
        await page.getByLabel('Service name').fill('Consultation');
        await page.getByLabel('Rate per service').fill('100.25');
        await page.getByText('Save service').click();
        await expect
          .poll(() => calls.find((c) => c.key === 'vendor_offering')?.body._fee)
          .toBe(10025);
      }
      if (tab === 'Messages') {
        await page.getByText('+ New message').click();
        await page.getByLabel('Subject').fill('Request');
        await page.getByRole('textbox', { name: 'Message', exact: true }).fill('Please advise');
        await page.getByText('Send message').click();
        await expect(page.getByText('Agency reply')).toBeVisible();
      }
      if (tab === 'Credentials') {
        await page.getByText('+ Upload credential').click();
        await page.locator('input[type=file]').setInputFiles({
          name: 'renew.pdf',
          mimeType: 'application/pdf',
          buffer: Buffer.from('fixture'),
        });
        await page.getByText('Submit for review').click();
        await expect
          .poll(() => calls.find((c) => c.key === 'vendor_credential')?.body._filename)
          .toBe('renew.pdf');
      }
      if (tab === 'Business profile') {
        for (const field of [
          'Specialty',
          'Qualifications',
          'Medical registration number',
          'Languages',
        ])
          await page.getByLabel(field).fill('Updated');
        await page.getByText('Save changes').click();
        await expect
          .poll(() => calls.find((c) => c.key === 'vendor_profile')?.body._details.cat.Specialty)
          .toBe('Updated');
      }
      if (tab === 'Notifications') {
        await page.getByText('Mark read', { exact: true }).click();
        await expect
          .poll(() => calls.find((c) => c.key === 'vendor_read')?.body._notice)
          .toBe('notice');
      }
      await fits(page);
    }
  });
}
test('Category-specific application and attachment', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const calls = await fixture(page, false, true);
  await page.goto('http://127.0.0.1:5273/portal/provider');
  await page.getByLabel('Business or professional name').fill('Fixture vendor');
  await page.getByLabel('City', { exact: true }).fill('Delhi');
  await page.getByLabel('Business phone').fill('12345678');
  await page.getByLabel('Provider type').selectOption('hotel');
  await expect(page.getByLabel('Room types')).toBeVisible();
  await page.getByLabel('Provider type').selectOption('cat');
  await expect(page.getByLabel('Room types')).toHaveCount(0);
  for (const field of ['Specialty', 'Qualifications', 'Medical registration number', 'Languages'])
    await page.getByLabel(field).fill('Test value');
  await page.locator('input[type=file]').setInputFiles({
    name: 'fixture.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('test'),
  });
  await fits(page);
  await page.getByText('Submit for review').click();
  await expect
    .poll(() => calls.find((c) => c.key === 'vendor_profile')?.body._details.cat.Specialty)
    .toBe('Test value');
});
test('Admin sees vendor responses on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await fixture(page, true);
  await page.goto('http://127.0.0.1:5272/bookings');
  await page.getByText('Test booking').click();
  await expect(page.getByText('Change time')).toBeVisible();
  await fits(page);
});
