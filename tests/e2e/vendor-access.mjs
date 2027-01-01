// Run against a fresh local review server. All data is synthetic.
import { chromium, expect } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({
  viewport: { width: 375, height: 850 },
  reducedMotion: 'reduce',
});
page.setDefaultTimeout(10000);
page.on('pageerror', (e) => console.error(e.message));
page.on('response', async (r) => {
  if (r.status() >= 400) console.error(r.url(), (await r.text()).slice(0, 170));
});
await page.route('**/*', (r) =>
  new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort(),
);
const go = (path) =>
  page.goto('http://127.0.0.1:51' + (process.env.REVIEW_OFFSET === '10' ? '9' : '8') + path);
const fits = async () =>
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(1);
try {
  await go('1/portal/provider');
  await page.getByText(/does not have permission/).waitFor();
  await go('2/clients');
  await page.getByText('Demo Client', { exact: true }).first().click();
  await fits();
  await Promise.all([
    page.waitForResponse((r) => r.url().endsWith('/grant_provider_role') && r.ok()),
    page.getByRole('button', { name: 'Grant vendor access' }).click(),
  ]);
  await go('1/portal/client');
  await page.getByText('View journey').waitFor();
  await go('1/portal/provider');
  const type = page.getByLabel('Provider type');
  for (const [label, field] of [
    ['Hotel', 'Property type'],
    ['Hospital', 'Departments'],
    ['Pharmacy', 'Pharmacy licence'],
    ['Doctor', 'Specialty'],
    ['Diagnostic Lab', 'Test categories'],
    ['Travel / Transport', 'Vehicle types'],
    ['Other', 'Service type'],
    ['Travel Agency', 'Agency registration'],
  ]) {
    await type.selectOption({ label });
    await expect(page.getByLabel(field, { exact: true })).toBeVisible();
    await fits();
  }
  console.log('Access grant, client retention and eight types passed');
  for (const label of [
    'Business or professional name',
    'City',
    'Business phone',
    'Agency registration',
    'Travel services',
    'Destinations served',
  ])
    await page
      .getByLabel(label, { exact: true })
      .fill(label === 'Business phone' ? '123456789' : 'Demo Travel');
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'demo.pdf', mimeType: 'application/pdf', buffer: Buffer.from('test') });
  await page.getByText('Submit for review').click();
  await page.getByText('Under review').waitFor();
  await page.getByText('Travel Agency', { exact: true }).waitFor();
  await go('2/providers/applications');
  await page.getByText('Demo Travel', { exact: true }).first().click();
  await page.getByText('Mark verified').first().click();
  await Promise.all([
    page.waitForResponse((r) => r.url().endsWith('process_provider_application') && r.ok()),
    page.getByText('Approve application').click(),
  ]);
  await go('1/portal/provider');
  await page.getByRole('heading', { level: 1, name: 'Travel bookings' }).waitFor();
  await page.getByText('Add trip', { exact: true }).waitFor();
  console.log('Selected travel agency, approved and opened the travel workspace');
  await go('4/portal/provider');
  await type.waitFor();
  await go('3/portal/provider');
  await page.getByText('Upcoming assignments').waitFor();
  console.log('Submission, pending review and approved workspace passed');
} catch (e) {
  console.error((await page.locator('body').innerText()).slice(-650));
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}
