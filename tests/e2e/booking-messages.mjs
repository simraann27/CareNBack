// Run immediately after booking-live.mjs on a fresh REVIEW_CASE=1 REVIEW_OFFSET=10 demo.
import { chromium, expect } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({
  viewport: { width: 375, height: 850 },
  reducedMotion: 'reduce',
  serviceWorkers: 'block',
});
context.setDefaultTimeout(12000);
const outside = [];
await context.route('**/*', (r) => {
  const url = new URL(r.request().url());
  if (url.hostname === '127.0.0.1') return r.continue();
  if (
    r.request().method() !== 'GET' ||
    !['font', 'stylesheet'].includes(r.request().resourceType())
  )
    outside.push(url.hostname);
  return r.abort();
});
const p = await context.newPage();
p.on('pageerror', (e) => console.error(e.message));
const go = (path) => p.goto('http://127.0.0.1:519' + path, { waitUntil: 'domcontentloaded' });
const button = (name) => p.getByRole('button', { name, exact: true });
const fits = async () =>
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(1);
const panel = p.locator('.bm-panel');
const verify = async (role) => {
  await expect(panel).toContainText('Delivery disabled');
  await expect(panel).toContainText(role + ' preview');
  await expect(panel.locator('.bm-subject')).toContainText('Completed');
  await expect(panel.locator('.bm-message')).toContainText('This booking is complete.');
  await expect(panel.locator('.bm-message')).not.toContainText('LIVE-REF');
  await fits();
  await button('WhatsApp').click();
  await expect(panel.locator('.bm-chat')).toContainText('This booking is complete.');
  await expect(panel.locator('.bm-chat')).toContainText('Care & Back');
  await expect(panel.locator('a')).toHaveCount(0);
  await fits();
  await button('Email').click();
  console.log(role, 'email and WhatsApp previews passed');
};
try {
  await go('2/bookings');
  await button('Message previews').click();
  for (const [value, label] of [
    ['agency_admin', 'Admin'],
    ['provider', 'Vendor'],
    ['client', 'Client'],
  ]) {
    await p.getByLabel('Recipient role').selectOption(value);
    await verify(label);
    await expect(p.getByLabel('Booking update', { exact: true }).locator('option')).toHaveCount(7);
  }
  await p.getByLabel('Booking update', { exact: true }).selectOption({ index: 4 });
  await expect(panel.locator('.bm-message')).toContainText('proposed a new time');
  await p.getByLabel('Recipient role').selectOption('all');
  await button('Older').click();
  await expect(panel).toContainText('Page 2');
  await p.setViewportSize({ width: 1440, height: 900 });
  await fits();
  await p.setViewportSize({ width: 360, height: 850 });
  await go('1/portal/client/bookings');
  await p.getByRole('button', { name: /Booking notifications/ }).click();
  await button('Preview email & WhatsApp').first().click();
  await verify('Client');
  await go('5/portal/provider/notifications');
  await button('Preview email & WhatsApp').first().click();
  await verify('Vendor');
  await go('6/portal/provider/notifications');
  await p.getByRole('heading', { name: 'Activity' }).waitFor();
  await expect(button('Preview email & WhatsApp')).toHaveCount(0);
  expect(outside).toEqual([]);
  console.log(
    'Role filters, pagination, isolation, mobile layout and zero outbound messaging requests passed',
  );
} catch (e) {
  console.error((await p.locator('body').innerText()).slice(-820));
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}
