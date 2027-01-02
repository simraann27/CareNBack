// Run after review.mjs against the isolated REVIEW_OFFSET=10 server.
import { chromium, expect } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({
  viewport: { width: 375, height: 870 },
  reducedMotion: 'reduce',
});
page.setDefaultTimeout(12000);
page.on('pageerror', (e) => console.error(e.message));
page.on('response', async (r) => {
  if (r.status() >= 400) console.error(r.url(), (await r.text()).slice(0, 180));
});
await page.route('**/*', (route) =>
  new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort(),
);
const go = (path) => page.goto('http://127.0.0.1:519' + path);
const click = (label) => page.getByText(label, { exact: true }).first().click();
const fits = async () =>
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(1);
const waitFor = (key) =>
  page.waitForResponse(
    (r) => r.url().includes(key) && r.ok() && ['POST', 'PATCH'].includes(r.request().method()),
  );
try {
  for (const [port, type, name, steps] of [
    [5, 'hotel', 'Hotel', ['Room ready', 'Checked in', 'Checked out']],
    [6, 'hospital_visit', 'Hospital', ['Checked in', 'In progress', 'Visit finished']],
    [7, 'pharmacy', 'Pharmacy', ['Preparing order', 'Order ready', 'Order fulfilled']],
    [8, 'travel_booking', 'Travel Agency', ['Ready for departure', 'In transit', 'Arrived']],
  ]) {
    const title = 'Local ' + type + ' ' + Date.now();
    const ref = 'REF-' + Date.now();
    await go('2/bookings');
    await click('Add Arrangement');
    await page.getByLabel('Booking case').selectOption({ index: 1 });
    await page.getByLabel('Booking type').selectOption(type);
    await page.getByLabel('Booking provider').selectOption({ label: 'Demo ' + name });
    await expect(page.getByLabel('Booking provider').locator('option')).toHaveCount(2);
    await page.getByLabel('Booking title').fill(title);
    await page.locator('input[type=datetime-local]').first().fill('2027-10-01T09:00');
    await Promise.all([waitFor('/bookings?'), click('Save Arrangement')]);
    await go('1/portal/client/bookings');
    const card = page.locator('article').filter({ hasText: title });
    await card
      .getByText(/Awaiting vendor/)
      .first()
      .waitFor();
    const id = (await card.locator('small').first().innerText()).split(' ').pop();
    await go(port + '/portal/provider');
    const assignment = page.locator('article').filter({ hasText: id });
    await assignment.getByText('Respond to agency').click();
    await assignment.locator('textarea').fill('Internal message');
    await Promise.all([waitFor('vendor_response'), assignment.getByText('Send response').click()]);
    await fits();
    await go('1/portal/client/journey');
    await card
      .getByText(/Vendor accepted/)
      .first()
      .waitFor();
    await expect(card).not.toContainText('Internal message');
    await go('2/bookings');
    await click(title);
    await page.getByText('Internal message').waitFor();
    await page.getByLabel('Booking status').selectOption('confirmed');
    await page.getByLabel('Confirmation reference').fill(ref);
    await Promise.all([waitFor('/bookings?'), click('Save Arrangement')]);
    await go(port + '/portal/provider');
    for (const step of steps) {
      await Promise.all([
        waitFor('advance_booking'),
        assignment.getByRole('button', { name: 'Mark ' + step, exact: true }).click(),
      ]);
    }
    await assignment.getByText(steps[2], { exact: true }).waitFor();
    await fits();
    await go('1/portal/client/bookings');
    await card.getByText(ref).waitFor();
    await card.getByText('Status history').click();
    for (const step of steps) await card.locator('li').getByText(step, { exact: true }).waitFor();
    await fits();
    await go('2/bookings');
    await click(title);
    await page.getByText(steps[2], { exact: true }).last().waitFor();
    await page.getByLabel('Booking status').selectOption('completed');
    await Promise.all([waitFor('/bookings?'), click('Save Arrangement')]);
    await go('1/portal/client/journey');
    await card.getByText('Completed', { exact: true }).first().waitFor();
    await go(port + '/portal/provider/bookings');
    await assignment.getByText('completed', { exact: true }).waitFor();
    console.log(type, 'assignment through completion passed');
  }
} catch (e) {
  console.error((await page.locator('body').innerText()).slice(-950));
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}
