// Run against a fresh node database/tests/review.mjs process.
import { chromium, expect } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome' });
const p = await browser.newPage({ viewport: { width: 375, height: 860 }, reducedMotion: 'reduce' });
p.setDefaultTimeout(12000);
p.on('pageerror', (e) => console.error(e.message));
p.on('response', async (r) => {
  if (r.status() >= 400) console.error(r.url(), (await r.text()).slice(0, 200));
});
await p.route('**/*', (r) =>
  new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort(),
);
const go = (path) =>
  p.goto('http://127.0.0.1:51' + (process.env.REVIEW_OFFSET === '10' ? '9' : '8') + path);
const click = (label) => p.getByText(label, { exact: true }).first().click();
const fits = async () =>
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(1);
const title = 'Consultation ' + Date.now();
try {
  await go('1/portal/client/inquiry');
  await p.locator('#inquiry-full-name').fill('Test Client');
  await p.locator('#inquiry-email').fill('client@example.invalid');
  await p.locator('#inquiry-phone').fill('12345678');
  await p.locator('#contact input[type=checkbox]').first().check({ force: true });
  await p.locator('#contact input[type=checkbox]').last().check();
  await fits();
  await click('Submit Inquiry');
  await click('Track my inquiry');
  await p
    .getByText(/Inquiry · received/i)
    .first()
    .waitFor();
  await fits();
  console.log('Inquiry tracked');
  await go('2/cases');
  await p.getByLabel('Assign coordinator').first().selectOption({ index: 1 });
  await fits();
  await click('Assign and open case');
  await p.getByLabel('Pipeline status', { exact: true }).selectOption('doctor_match_quote');
  await Promise.all([
    p.waitForResponse((r) => r.url().endsWith('/transition_case_status') && r.ok()),
    click('Update'),
  ]);
  await click('Client-Visible Update');
  await p.locator('textarea').last().fill('Welcome to your consultation');
  await click('Save Update');
  await p.getByText('Welcome to your consultation', { exact: true }).last().waitFor();
  await fits();
  await click('Book vendor');
  await p.getByLabel('Booking provider').selectOption({ label: 'Demo Clinic' });
  expect(await p.getByLabel('Booking case').inputValue()).toBeTruthy();
  await p.getByLabel('Booking title').fill(title);
  await p.locator('input[type=datetime-local]').first().fill('2027-09-21T13:00');
  await click('Save Arrangement');
  await p.getByText(title).first().waitFor();
  console.log('Assigned and booked');
  await go('3/portal/provider');
  await p
    .getByRole('navigation', { name: 'Vendor workspace' })
    .getByRole('link', { name: 'Bookings' })
    .click();
  await p.getByText('Respond to agency').first().click();
  await Promise.all([
    p.waitForResponse((r) => r.url().endsWith('/vendor_response') && r.ok()),
    click('Send response'),
  ]);
  await fits();
  await go('2/bookings');
  await click(title);
  await p.getByText(/Vendor response.*accept/).waitFor();
  await p.getByLabel('Booking status').selectOption('confirmed');
  await p.getByLabel('Confirmation reference').fill('DEMO123');
  await Promise.all([
    p.waitForResponse((r) => r.request().method() === 'PATCH' && r.ok()),
    click('Save Arrangement'),
  ]);
  console.log('Accepted and confirmed');
  for (const width of [360, 768, 1440]) {
    await p.setViewportSize({ width, height: 880 });
    await go('1/portal/client/journey');
    await p.getByText('DEMO123').waitFor();
    await p.getByText('Welcome to your consultation').waitFor();
    await p.getByText('Doctor matching and quote').first().waitFor();
    await fits();
    await go('1/portal/client/bookings');
    await p.getByText('DEMO123').waitFor();
    await fits();
    console.log('Journey and bookings passed', width);
  }
} catch (e) {
  console.error((await p.locator('body').innerText()).slice(-1100));
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}
