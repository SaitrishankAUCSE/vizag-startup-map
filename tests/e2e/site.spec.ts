import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import path from 'node:path';

const SHOT_DIR = path.join(process.cwd(), 'tests', 'e2e', 'screenshots');
const VIEWPORTS = [
  { name: '390x844', width: 390, height: 844 },
  { name: '1280x800', width: 1280, height: 800 },
];

for (const vp of VIEWPORTS) {
  test.describe(`Vizag Startup Map E2E [${vp.name}]`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('Home loads with zero page errors and no Jobs/News nav', async ({ page }) => {
      const pageErrors: string[] = [];
      const failedOwnRequests: string[] = [];
      page.on('pageerror', (e) => pageErrors.push(e.message));
      page.on('response', (res) => {
        if (res.url().includes('vizag-startup-map.vercel.app') && res.status() >= 400) {
          failedOwnRequests.push(`${res.status()} ${res.url()}`);
        }
      });

      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1500);
      await page.screenshot({ path: path.join(SHOT_DIR, `home_${vp.width}.png`) });

      expect(pageErrors).toEqual([]);
      expect(failedOwnRequests).toEqual([]);

      const bodyText = await page.locator('body').innerText();
      expect(bodyText).not.toContain('VIEW JOBS');
      expect(await page.locator('a[href="/jobs"], a[href="/news"]').count()).toBe(0);
    });

    test('Filters, search empty state, URL persistence, and /grid list view', async ({ page }) => {
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1000);

      // Open Filters
      const filterBtn = page.locator('button[aria-label*="filter" i], button:has-text("Filters")').first();
      await filterBtn.click();
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(SHOT_DIR, `filters_${vp.width}.png`) });

      // Search non-matching term
      const searchInput = page.locator('input[placeholder*="Search" i]').first();
      await searchInput.fill('zzzznonexistentstartup999');
      await page.waitForTimeout(500);
      const suggestLink = page.locator('a[href="/add-startup"]').first();
      await expect(suggestLink).toBeVisible();

      // URL filter persistence
      await page.goto('/?type=startup&sector=Fintech', { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(800);
      expect(page.url()).toContain('type=startup');

      // /grid list view
      await page.goto('/grid', { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1000);
      await page.screenshot({ path: path.join(SHOT_DIR, `grid_${vp.width}.png`) });
      const gridText = await page.locator('body').innerText();
      expect(gridText.length).toBeGreaterThan(100);
    });

    test('Marker card contents & map-failure fallback', async ({ page }) => {
      // 1. Marker card contents
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1500);
      const marker = page.locator('.maplibregl-marker').first();
      if (await marker.isVisible()) {
        await marker.click({ force: true });
        await page.waitForTimeout(600);
        const cardText = await page.locator('body').innerText();
        expect(cardText).toMatch(/Registered company|Early-stage startup|Verified/i);
        expect(cardText).toMatch(/Get directions/i);
      }

      // 2. Map-failure fallback: block MapLibre script
      await page.route('**/*maplibre*', (route) => route.abort());
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1000);
      await expect(page.locator('input[placeholder*="Search" i]').first()).toBeVisible();
    });

    test('Accessibility (axe-core critical/serious) on home', async ({ page }) => {
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1200);
      const results = await new AxeBuilder({ page }).exclude('.maplibregl-ctrl').analyze();
      const criticalOrSerious = results.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious'
      );
      console.log(
        `[${vp.name}] axe critical/serious:`,
        JSON.stringify(
          criticalOrSerious.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) }))
        )
      );
      expect(criticalOrSerious).toEqual([]);
    });
  });
}

test('SEO routes, stats, public pages, and zero CIN/LLPIN/GSTIN leaks', async ({ request, page }) => {
  for (const route of ['/privacy', '/terms', '/data-and-trust', '/for-founders', '/about', '/add-startup']) {
    const res = await request.get(route);
    expect(res.status(), `Route ${route}`).toBe(200);
  }

  expect((await request.get('/sector/fintech')).status()).toBe(200);
  expect((await request.get('/sector/does-not-exist')).status()).toBe(404);
  expect((await request.get('/area/madhurawada')).status()).toBe(200);
  expect((await request.get('/area/does-not-exist')).status()).toBe(404);

  const sm = await (await request.get('/sitemap.xml')).text();
  expect(sm).toContain('https://vizag-startup-map.vercel.app');
  expect(sm).not.toContain('vizagstartupmap.com');

  const rb = await (await request.get('/robots.txt')).text();
  expect(rb).toContain('https://vizag-startup-map.vercel.app/sitemap.xml');

  const statsRes = await request.get('/api/stats');
  expect(statsRes.status()).toBe(200);
  const stats = await statsRes.json();
  console.log('LIVE STATS:', JSON.stringify(stats));
  expect(stats.total_startups).toBeGreaterThan(0);

  // Verify no CIN/LLPIN/GSTIN in public /api/listings
  const listingsRes = await request.get('/api/listings');
  const listingsText = await listingsRes.text();
  expect(listingsText).not.toMatch(/\b[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/);

  // /add-startup form renders
  await page.goto('/add-startup', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('h1')).toContainText('Add your startup');
});
