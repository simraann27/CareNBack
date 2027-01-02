import { test, expect } from '@playwright/test';

const origin = 'http://127.0.0.1:5271';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('sb-fixture-auth-token', JSON.stringify({
      access_token: 'fixture', refresh_token: 'fixture', expires_at: Date.now() / 1000 + 3600,
      user: { id: 'test', email: 'test@example.invalid', user_metadata: {} },
    }));
  });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    if (url.hostname !== 'fixture.supabase.invalid') return route.abort();
    const table = url.pathname.split('/').pop();
    const headers = { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'Content-Range' };
    if (table === 'invoices') return route.fulfill({ status: 200, headers: {...headers, 'content-range':'0-1/2'} });
    const fixture = {
      profiles: [{ id: 'test', full_name: 'Taylor Example', updated_at: '2026-01-01' }],
      user_roles: [{role:'client'}],
      client_documents: [{id:'file',file_name:'travel.pdf',created_at:'2026-01-02'}],
      client_journey: {inquiries:[],cases:[{
        case_number:'CB-123', coordinator:'Coordinator A', status:'preparing_confirmed',
        bookings:[{status:'confirmed',start:'2099-01-01T01:00:00Z'}],
      }]},
    };
    return route.fulfill({json:fixture[table] ?? [], headers:{...headers,'content-range':'0-0/1'}});
  });
});

test('Emergency contact validates, saves, reloads, edits and clears on mobile', async ({ page }) => {
  await page.setViewportSize({width:360, height:800});
  const writes = [];
  let details = null;
  await page.route('https://fixture.supabase.invalid/rest/v1/client_profiles*', async route => {
    const request = route.request();
    const method = request.method();
    const query = new URL(request.url()).searchParams;
    if (method === 'POST' || method === 'PATCH') {
      const body = request.postDataJSON();
      writes.push([method, body, query.get('profile_id')]);
      details = { ...details, ...body };
    }
    const rows = details ? [details] : [];
    await route.fulfill({json: method === 'GET' ? rows : details});
  });
  await page.goto(origin + '/portal/client/profile');
  const section = page.getByRole('region', { name: 'Emergency contact' });
  const phone = section.getByRole('textbox');
  const save = section.getByRole('button', { name: 'Save number' });
  await section.getByText('Add number').click();
  await phone.fill('123');
  await save.click();
  await expect(section.getByRole('alert')).toContainText('7 to 15 digits');
  expect(writes).toHaveLength(0);
  await phone.fill('+1 (202) 555-0100');
  await save.click();
  await expect(section.getByText('+12025550100')).toBeVisible();
  await page.reload();
  await section.getByText('Edit number').click();
  await expect(phone).toHaveValue('+12025550100');
  await phone.fill('2025550101');
  await save.click();
  await expect(section.getByText('2025550101')).toBeVisible();
  await section.getByText('Edit number').click();
  await phone.clear();
  await save.click();
  await expect(section.getByText('Not provided')).toBeVisible();
  expect(writes).toEqual([
    ['POST', {profile_id:'test', emergency_contact_phone:'+12025550100'}, null],
    ['PATCH', {emergency_contact_phone:'2025550101'}, 'eq.test'],
    ['PATCH', {emergency_contact_phone:null}, 'eq.test'],
  ]);
});

test('Dashboard combines profile activity with the active case and billing totals', async ({ page }) => {
  await page.goto(origin + '/portal/client');
  await expect(page.getByRole('heading',{level:1})).toContainText('Taylor');
  await expect(page.getByText('Coordinator A')).toBeVisible();
  await expect(page.getByText('Preparing for travel',{exact:true})).toBeVisible();
  await expect(page.getByText('Uploaded travel.pdf')).toBeVisible();
  await expect(page.getByRole('link',{name:/Open invoices/})).toContainText('2');
  await expect(page.getByRole('link',{name:/Upcoming appointments/})).toContainText('1');
  await expect(page.getByRole('link',{name:'View journey'})).toHaveAttribute('href','/portal/client/journey');
  await expect(page.getByRole('link',{name:'New inquiry',exact:true}).first()).toHaveAttribute('href','/portal/client/inquiry');
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({width,height:850});
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});
