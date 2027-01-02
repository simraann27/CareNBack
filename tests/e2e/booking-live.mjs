// Run against REVIEW_CASE=1 REVIEW_OFFSET=10. No page reloads or manual refresh.
import { chromium, expect } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({
  reducedMotion: 'reduce',
  viewport: { width: 390, height: 844 },
});
context.setDefaultTimeout(12000);
await context.route('**/*', (r) =>
  new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort(),
);
const title = 'Live ' + Date.now();
const open = async (path) => {
  const p = await context.newPage();
  p.on('pageerror', (e) => console.error(path, e.message));
  p.on('response', async (r) => {
    if (r.status() >= 400) console.error(path, r.url(), (await r.text()).slice(0, 180));
  });
  await p.goto('http://127.0.0.1:519' + path, { waitUntil: 'domcontentloaded' });
  return p;
};
const click = (p, text) => p.getByText(text, { exact: true }).first().click();
const bell = (p) => p.getByRole('button', { name: /Booking notifications,/ });
const card = (p) => p.locator('article').filter({ hasText: title });
const fits = async (p) =>
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(1);
try {
  const [a, c, v, inbox] = await Promise.all(
    [
      '2/bookings',
      '1/portal/client/bookings',
      '5/portal/provider',
      '5/portal/provider/notifications',
    ].map(open),
  );
  await bell(c).click();
  await c.getByText('Live updates').waitFor();
  await inbox.getByRole('heading', { name: 'Activity' }).waitFor();
  await v.getByRole('heading', { level: 1, name: 'Rooms' }).waitFor();
  await bell(a).click();
  await a.getByText('Live updates').waitFor();
  await bell(a).click();
  const verify = async (label, count) => {
    for (const p of [a, c])
      await expect(bell(p)).toHaveAccessibleName('Booking notifications, ' + count + ' unread', {
        timeout: 6000,
      });
    await expect(c.locator('#booking-updates article').first()).toContainText(label, {
      timeout: 6000,
    });
    await expect(inbox.locator('.vendor-item').first()).toContainText(label, { timeout: 6000 });
    await expect(card(c).locator('span').first()).toContainText(label, { timeout: 6000 });
    console.log(label, 'received across all three roles');
  };
  await click(a, 'Add Arrangement');
  await a.getByLabel('Booking case').selectOption({ index: 1 });
  await a.getByLabel('Booking type').selectOption('hotel');
  await a.getByLabel('Booking provider').selectOption({ label: 'Demo Hotel' });
  await a.getByLabel('Booking title').fill(title);
  await a.locator('input[type=datetime-local]').first().fill('2027-10-01T11:00');
  await click(a, 'Save Arrangement');
  await verify('Assigned', 1);
  await click(v, 'Respond to agency');
  await click(v, 'Send response');
  await verify('Vendor accepted', 2);
  await click(a, title);
  await a.getByText(/Vendor response.*accept/).waitFor();
  await a.getByLabel('Booking status').selectOption('changed');
  await a.locator('input[type=datetime-local]').first().fill('2027-10-02T12:00');
  await click(a, 'Save Arrangement');
  await verify('Rescheduled', 3);
  await click(v, 'Respond to agency');
  await click(v, 'Send response');
  await verify('Vendor accepted', 4);
  await click(a, title);
  await a.getByLabel('Booking status').selectOption('confirmed');
  await a.getByLabel('Confirmation reference').fill('LIVE-REF');
  await click(a, 'Save Arrangement');
  await verify('Confirmed by agency', 5);
  await click(a, title);
  await click(v, 'Mark Room ready');
  await verify('Room ready', 6);
  await click(a, 'Load latest booking');
  await a.getByLabel('Booking status').selectOption('completed');
  await click(a, 'Save Arrangement');
  await verify('Completed', 7);
  await expect(v.getByText('Agency assignments', { exact: true })).toHaveCount(0);
  await bell(a).click();
  await expect(a.locator('#booking-updates article').first()).toContainText('Completed');
  await click(c, 'Mark read');
  await expect(bell(c)).toHaveAccessibleName('Booking notifications, 6 unread');
  await click(a, 'Mark all read');
  await expect(bell(a)).toHaveAccessibleName('Booking notifications, 0 unread');
  await expect(bell(c)).toHaveAccessibleName('Booking notifications, 6 unread');
  await click(inbox, 'Mark all read');
  await expect(v.getByRole('link', { name: 'Notifications, 0 unread' })).toBeVisible();
  for (const p of [a, c, v, inbox]) await fits(p);
  console.log('Independent read state, cross-tab updates and mobile layout passed');
} catch (e) {
  for (const p of context.pages())
    console.error(p.url(), (await p.locator('body').innerText()).slice(0, 340));
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}
