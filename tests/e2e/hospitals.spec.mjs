import { test, expect } from '@playwright/test';

for (const width of [360, 768, 1280]) {
  test('Public hospital directory at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.route('**/*', route => route.request().url().startsWith('http://127.0.0.1:5271/')
      ? route.continue() : route.abort());
    await page.goto('http://127.0.0.1:5271/');
    const section = page.locator('#hospitals');
    await expect(section.locator('article')).toHaveCount(3);
    await section.getByRole('link', { name: 'Search hospitals' }).click();
    await expect(page).toHaveTitle(/Hospitals across India/);
    await expect(section.locator('article')).toHaveCount(10);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /\/hospitals$/);
    for (const card of await section.locator('article').all()) {
      await expect(card.locator('a[href^="tel:"]')).toHaveAttribute('href', /^tel:\+91\d{10}$/);
      await expect(card.getByText('Hospital website')).toHaveAttribute('href', /^https:\/\//);
      await expect(card.getByText('Directions')).toHaveAttribute('href', /maps\/search/);
    }
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.getByLabel('City', {exact:true}).selectOption({label:'New Delhi'});
    await expect(section.locator('article')).toHaveCount(1);
    await page.getByLabel('Specialty', {exact:true}).selectOption({label:'Liver transplant'});
    await expect(section.getByText(/No matches/)).toBeVisible();
    await page.getByText('Clear filters').click();
    for (const city of ['Mumbai', 'Bengaluru', 'Chennai', 'Kolkata', 'Indore', 'Patna', 'Lucknow']) {
      await page.getByLabel('City', {exact:true}).selectOption({label:city});
      await expect(section.locator('article')).toHaveCount(1);
      await expect(section.locator('article address')).toContainText(city);
    }
    await page.getByText('Clear filters').click();
    await page.getByRole('searchbox').fill('Bangalore cardiac');
    await expect(section.locator('article')).toContainText('Bengaluru');
    await page.getByRole('searchbox').fill('Gurgaon cardiac');
    await expect(section.locator('article')).toHaveCount(2);
    await page.goBack();
    await expect(page).toHaveTitle(/Medical Travel Concierge/);
    for (const path of ['/privacy', '/terms', '/doctors']) {
      await page.goto('http://127.0.0.1:5271' + path);
      await expect(page.getByRole('heading', {level:1})).toBeVisible();
      await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content',await page.title());
      await expect(page.locator('body')).not.toContainText(/phase 1|scheduled future|legal placeholder|coming soon|platform launch/i);
    }
    await page.getByRole('link', {name:'Request a specialist'}).click();
    await expect(page.getByRole('checkbox', {name:'Medical and Doctor Coordination'})).toBeChecked();
    await page.goto('http://127.0.0.1:5271/sign-in');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content',/noindex/);
  });
}
