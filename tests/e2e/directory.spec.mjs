import { test, expect } from '@playwright/test';

const root = 'http://127.0.0.1:5271';
const categories = ['hotel', 'pharmacy', 'travel-agency'].map(slug => ({
  slug, id: slug, name: slug === 'hotel' ? 'Hotels' : slug === 'pharmacy' ? 'Pharmacies' : 'Travel agencies',
}));

async function directory(page, empty = false) {
  const requests = [];
  await page.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === root) return route.continue();
    if (url.hostname !== 'fixture.supabase.invalid') return route.abort();
    const table = url.pathname.split('/').pop();
    if (table === 'submit_care_inquiry') {
      requests.push(req.postDataJSON()._form);
      return route.fulfill({ json: { reference: 'TEST-REF' } });
    }
    const fixtures = {
      service_categories: categories,
      provider_public_profiles: empty ? [] : [
        { provider_profile_id:'stay', display_name:'Test Suites', description:'Accessible rooms',
          directory_phone:'+911234567890', directory_city:'Gurugram', directory_service:'Nightly stay',
          directory_currency:'INR', directory_price_cents:250000, website_url:'https://stay.example.org', is_published:true },
        { provider_profile_id:'rx', display_name:'Test Pharmacy', website_url:'javascript:alert(1)', is_published:true },
        { provider_profile_id:'hidden', display_name:'Inactive category', is_published:true },
      ],
      provider_categories: [
        {provider_profile_id:'stay',category_id:'hotel'}, {provider_profile_id:'rx',category_id:'pharmacy'},
        {provider_profile_id:'hidden',category_id:'inactive'},
      ],
      provider_locations:[{provider_profile_id:'rx', india_cities:{name:'Delhi'}}],
    };
    if (table === 'provider_public_profiles') expect(url.searchParams.get('is_published')).toBe('eq.true');
    if (!(table in fixtures)) return route.abort();
    return route.fulfill({json:fixtures[table]});
  });
  return requests;
}

for (const width of [360, 768, 1280]) {
  test('Published services, filters and inquiry at ' + width, async ({page}) => {
    await page.setViewportSize({ width, height: 840 });
    const requests = await directory(page);
    await page.goto(root + '/directory');
    await expect(page.locator('article')).toHaveCount(2);
    await expect(page.locator('article').filter({hasText:'Test Pharmacy'}).getByText('Website')).toHaveCount(0);
    await expect(page.getByText(/INR.*2,500/)).toBeVisible();
    await expect(page.locator('a[href^="tel:"]')).toHaveAttribute('href','tel:+911234567890');
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.locator('main').screenshot({path: test.info().outputPath('directory-' + width + '.png')});
    await page.getByRole('button',{name:'Hotels'}).click();
    await page.getByLabel('Location',{exact:true}).selectOption('Delhi');
    await expect(page.getByText('No providers match these filters')).toBeVisible();
    await page.getByText('Clear filters').click();
    await page.getByRole('searchbox').fill('accessible');
    await page.getByText('View services').click();
    await expect(page.getByRole('heading',{name:'Test Suites'})).toBeVisible();
    await page.getByRole('button',{name:'Ask our concierge'}).click();
    await expect(page.getByText(/This inquiry goes to/)).toBeVisible();
    await page.locator('[name=fullName]').fill('Test Visitor');
    await page.locator('[name=email]').fill('visitor@example.invalid');
    await page.locator('[name=phone]').fill('1234567890');
    await page.locator('[name=country]').fill('India');
    await page.getByRole('checkbox',{name:/I consent/}).check();
    await page.getByRole('button',{name:'Submit Inquiry'}).click();
    await expect(page).toHaveURL(/directory\/stay/);
    await expect.poll(()=>requests.length).toBe(1);
    expect(requests[0].additionalInfo).toContain('Test Suites (stay)');
    expect(requests[0].selectedServices).toContain('Accommodation and Daily Living');
    await page.getByText('All providers',{exact:true}).click();
    await expect(page.getByRole('searchbox')).toHaveValue('accessible');
  });
}
test('Empty public catalogue still offers a concierge route', async ({page})=>{
  await directory(page,true);
  await page.goto(root+'/directory');
  await expect(page.getByText('No published providers yet')).toBeVisible();
  await page.getByRole('button',{name:'Hotels'}).click();
  await page.getByRole('main').getByText('Ask our concierge').click();
  await expect(page.getByRole('checkbox',{name:'Accommodation and Daily Living'})).toBeChecked();
});
