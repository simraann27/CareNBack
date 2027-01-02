// Run against database/tests/review.mjs with REVIEW_OFFSET=10.
import { chromium, expect } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ reducedMotion: 'reduce' });
page.setDefaultTimeout(7500);
page.on('pageerror', (e) => console.error(e.message));
page.on('response', async (r) => {
  if (r.status() >= 400) console.error(r.url(), (await r.text()).slice(0, 160));
});
await page.route('**/*', (r) =>
  new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort(),
);
const button = (name) => page.getByRole('button', { name, exact: true });
const fits = async () =>
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(1);
try {
  for (const [number, slug, title, singular, status] of [
    [5, 'hotel', 'Rooms', 'room', 'Reserved'],
    [6, 'hospital', 'Appointments', 'appointment', 'Checked in'],
    [7, 'pharmacy', 'Pharmacy orders', 'order', 'Preparing'],
    [8, 'travel-agency', 'Travel bookings', 'trip', 'Reserved'],
  ]) {
    const ref = 'TEST-' + Date.now();
    const url = 'http://127.0.0.1:519' + number + '/portal/provider';
    await page.setViewportSize({ width: 360, height: 850 });
    await page.goto(url);
    await page.getByRole('heading', { level: 1, name: title }).waitFor();
    await button('Add ' + singular).click();
    await page.locator('[name=reference]').fill(ref);
    if (number !== 7) await page.locator('[name=detail]').fill('Test');
    await page.locator('[name=resource]').fill('Resource ' + ref);
    if (number !== 6) await page.locator('[name=rate]').fill('2500');
    if (number !== 7) {
      await page.locator('[name=starts]').fill('2027-04-15T12:00');
      await page.locator('[name=ends]').fill('2027-04-16T12:00');
    }
    await fits();
    if (number === 5) {
      await page.locator('[name=ends]').fill('2027-04-14T12:00');
      await button('Save room').click();
      await page.getByRole('alert').filter({ hasText: 'End must be after start' }).waitFor();
      await page.locator('[name=ends]').fill('2027-04-16T12:00');
    }
    await button('Save ' + singular).click();
    await button('Edit ' + ref).waitFor();
    if (number === 6) {
      await button('Add appointment').click();
      await page.locator('[name=reference]').fill(ref + '-2');
      await page.locator('[name=detail]').fill('Second');
      await page.locator('[name=resource]').fill('Resource ' + ref);
      await page.locator('[name=starts]').fill('2027-04-15T13:00');
      await page.locator('[name=ends]').fill('2027-04-15T14:00');
      await button('Save appointment').click();
      await page.getByRole('alert').filter({ hasText: 'already has an appointment' }).waitFor();
      await button('Cancel').click();
    }
    await button('Edit ' + ref).click();
    await page.locator('[name=status]').selectOption(status);
    await button('Save ' + singular).click();
    await page.getByText(status, { exact: true }).first().waitFor();
    await page.reload();
    await button('Edit ' + ref).waitFor();
    await page
      .locator('article')
      .filter({ hasText: ref })
      .getByText(status, { exact: true })
      .waitFor();
    await fits();
    await page.getByRole('searchbox').fill(ref);
    await button('Search').click();
    await button('Edit ' + ref).click();
    await page.locator('[name=status]').selectOption('Archived');
    await button('Save ' + singular).click();
    await page.getByRole('button', { name: /Archived · [1-9]/ }).click();
    await button('Edit ' + ref).waitFor();
    for (const width of [768, 1440]) {
      await page.setViewportSize({ width, height: 850 });
      await fits();
    }
    await page.getByRole('link', { name: 'Overview', exact: true }).click();
    await page.getByText('Upcoming assignments').waitFor();
    await page.getByRole('link', { name: title, exact: true }).click();
    await expect(page).toHaveURL(url + '/work/' + slug);
    await page.goto(url + '/work/' + (number === 5 ? 'pharmacy' : 'hotel'));
    await expect(page).toHaveURL(url + '/overview');
    console.log(slug, 'passed');
  }
} catch (e) {
  console.error((await page.locator('body').innerText()).slice(-650));
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}
