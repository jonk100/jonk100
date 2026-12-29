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
      const { extra, culprits } = await page.evaluate(() => {
        const extra = document.documentElement.scrollWidth - innerWidth;
        if (extra <= 0) return { extra, culprits: [] as string[] };
        // Name the innermost elements that stick out, so a failure says where to look.
        // Skip what sits inside its own scroll box, like code blocks: it scrolls there, not the page.
        const clipped = (el: Element) => {
          for (let up = el.parentElement; up && up !== document.documentElement; up = up.parentElement) {
            if (getComputedStyle(up).overflowX !== 'visible') return true;
          }
          return false;
        };
        const right = (el: Element) => el.getBoundingClientRect().right;
        const all = [document.body, ...document.body.querySelectorAll('*')];
        const wide = all.filter((el) => right(el) > innerWidth && !clipped(el));
        const innermost = wide.filter((el) => !wide.some((other) => other !== el && el.contains(other)));
        // Text can spill out of a box that itself fits, like a long word in a heading
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const range = document.createRange();
        for (let node = walker.nextNode(); node && innermost.length < 3; node = walker.nextNode()) {
          const parent = node.parentElement;
          if (!parent || clipped(node as unknown as Element) || !node.textContent?.trim()) continue;
          range.selectNodeContents(node);
          if (range.getBoundingClientRect().right > innerWidth && !innermost.includes(parent)) innermost.push(parent);
        }
        // Nothing sticks out on its own? Then list what reaches furthest right
        const picks = innermost.length ? innermost : [...all].sort((a, b) => right(b) - right(a));
        const culprits = picks.slice(0, 3).map((el) => {
          const name = el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? `.${el.className.trim().split(/\s+/).join('.')}` : '');
          return `${name} "${(el.textContent ?? '').trim().slice(0, 40)}" ends at ${right(el).toFixed(1)}px`;
        });
        return { extra, culprits };
      });
      expect.soft(extra, `sideways scrolling at ${width}px: ${culprits.join('; ') || 'nothing found'}`).toBeLessThanOrEqual(0);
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
