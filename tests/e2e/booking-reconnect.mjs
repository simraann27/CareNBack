// End the first SSE connection, save a booking during the gap, then let
// EventSource reconnect. No browser focus or manual refresh is needed.
import { chromium, expect } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome' });
const p = await browser.newPage({ reducedMotion: 'reduce' });
p.setDefaultTimeout(15000);
const admin = 'http://127.0.0.1:5192/rest/v1/';
const client = 'http://127.0.0.1:5191';
let release;
const gate = new Promise((r) => {
  release = r;
});
let attempts = 0;
await p.route('**/*', async (route) => {
  const url = new URL(route.request().url());
  if (url.hostname !== '127.0.0.1') return route.abort();
  if (url.pathname === '/rest/v1/booking-events') {
    if (++attempts === 1)
      return route.fulfill({
        status: 200,
        contentType: 'text/event-stream',
        body: 'retry: 500\n\n',
      });
    await gate;
  }
  return route.continue();
});
try {
  await p.goto(client + '/portal/client/bookings');
  await p.getByRole('button', { name: /Booking notifications/ }).click();
  await expect.poll(() => attempts, { timeout: 10000 }).toBeGreaterThanOrEqual(2);
  await p.getByText(/Reconnecting/).waitFor();
  const title = 'Gap ' + Date.now();
  const cases = await (await p.request.get(admin + 'cases')).json();
  const vendors = await (
    await p.request.post(admin + 'rpc/booking_providers', { data: {} })
  ).json();
  const saved = await p.request.post(admin + 'bookings', {
    data: {
      case_id: cases[0].id,
      provider_profile_id: vendors.find((v) => v.types.includes('hotel')).id,
      booking_type: 'hotel',
      title,
      status: 'pending_confirmation',
    },
  });
  expect(saved.ok()).toBeTruthy();
  const [job] = await saved.json();
  await expect(p.getByText(title)).toHaveCount(0);
  release();
  await p.getByText('Live updates').waitFor();
  await p.getByText(title).waitFor();
  await expect(p.locator('#booking-updates article').first()).toContainText(job.id.slice(0, 8));
  console.log('Missed assignment and alert reconciled after stream reconnected');
} finally {
  release();
  await browser.close();
}
