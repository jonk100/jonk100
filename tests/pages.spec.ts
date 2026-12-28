import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const sitemap = readFileSync('dist/sitemap-0.xml', 'utf8');
const pages = [...sitemap.matchAll(/<loc>https:\/\/dev\.jksongs\.com(.*?)<\/loc>/g)].map(([, path]) => path || '/');

test('the sitemap lists the main pages', () => {
  expect(pages).toEqual(expect.arrayContaining(['/', '/blog', '/glossary', '/other-projects', '/projects/chordsheet', '/projects/plugins', '/projects/slaktrak', '/projects/wready']));
});

for (const path of [...pages, '/404']) {
  test(`${path} works on a computer and a phone`, async ({ page }) => {
    const problems: string[] = [];
    page.on('console', (message) => { if (message.type() === 'error') problems.push(message.text()); });
    page.on('pageerror', (error) => problems.push(error.message));
    await page.goto(path);
    await expect(page.locator('h1').first()).toBeVisible();

    for (const width of [1360, 820, 390, 320]) {
      await page.setViewportSize({ width, height: 860 });
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect.soft(extra, `sideways scrolling at ${width}px`).toBeLessThanOrEqual(0);
      if (width !== 1360 && width !== 390) continue;
      const axe = new AxeBuilder({ page });
      // Code has the same colors at every width, and thousands of words to check
      if (width === 390) axe.exclude('pre code');
      const { violations } = await axe.analyze();
      const found = violations.map(({ id, nodes }) => `${id}: ${nodes.slice(0, 5).map((node) => node.target).join(' | ')}`);
      expect.soft(found, `accessibility at ${width}px`).toEqual([]);
    }

    const broken = await page.evaluate(async () => {
      const images = [...document.images];
      images.forEach((image) => { image.loading = 'eager'; });
      await Promise.all(images.map((image) => image.decode().catch(() => {})));
      return images.filter((image) => !image.naturalWidth).map((image) => image.src);
    });
    expect(broken, 'pictures that did not load').toEqual([]);
    expect(problems).toEqual([]);
  });
}

const built = (path: string) => readFileSync(`dist${path === '/' ? '/index' : path}.html`, 'utf8');

test('every link inside the site leads somewhere', () => {
  const broken: string[] = [];
  for (const path of [...pages, '/404']) {
    for (const [, link] of built(path).matchAll(/<a\s[^>]*?href="([/#][^"]*)"/g)) {
      const [to, id] = link.split('#');
      try {
        if (!id || built(to || path).includes(`id="${decodeURIComponent(id)}"`)) continue;
      } catch { /* no such page */ }
      if (id || !pages.includes(to)) broken.push(`${path} → ${link}`);
    }
  }
  expect(broken).toEqual([]);
});

test('nothing private is published', () => {
  for (const path of pages) expect(built(path), path).not.toMatch(/@gmail\.com|workers\.dev/i);
});
