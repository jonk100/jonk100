import { expect, test, type Page } from '@playwright/test';

const bars = (page: Page, where = '#sheet') => page.locator(`${where} .bar`);
const said = async (page: Page) => (await bars(page).evaluateAll((all) => all.map((bar) => bar.getAttribute('aria-label')))).map((label) => label!.replace(/^Play | ×\d+$/g, ''));

test('the front page chart plays, and stops', async ({ page }) => {
  await page.goto('/');
  const play = page.locator('#play');
  await expect(bars(page, '#chart')).toHaveCount(20);
  await play.click();
  await expect(play).toHaveText('Stop');
  await expect(bars(page, '#chart').first()).toHaveClass(/\bon\b/);
  await expect(bars(page, '#chart').nth(1)).toHaveClass(/\bon\b/);
  await expect(bars(page, '#chart').first()).toHaveClass(/done/);
  await play.click();
  await expect(play).toHaveText('Play the chart');
  await expect(page.locator('#chart .on, #chart .done')).toHaveCount(0);
});

test('pressing one bar plays only that chord', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Play Dadd9' }).click();
  await expect(page.locator('#chart .on')).toHaveCount(1);
  await expect(page.locator('#chart .on')).toHaveCount(0);
  await expect(page.locator('#play')).toHaveText('Play the chart');
});

test('ChordSheet reads what is typed, in any key', async ({ page }) => {
  await page.goto('/projects/chordsheet');
  await expect(bars(page)).toHaveCount(20);
  await page.locator('#text').fill(':Verse\n(G B7 Em D/F#\nCmaj7 G_D % *)x3');
  await expect(bars(page)).toHaveCount(8);
  await expect(page.locator('#sheet .times')).toHaveText('×3');
  await page.locator('#up').click();
  await page.locator('#up').click();
  await expect(page.locator('#key')).toHaveText('Key of A');
  expect(await said(page)).toEqual(['A', 'C#7', 'F#m', 'E/G#', 'Dmaj7', 'A E', 'repeat', 'an empty bar']);
  await page.locator('#numbers').click();
  await expect(page.locator('#numbers')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => (await said(page))[0]).toBe('1');
  await page.locator('#numbers').click();
  for (let i = 0; i < 12; i++) await page.locator('#down').click();
  await expect(page.locator('#key')).toHaveText('Key of A');
});

test('ChordSheet shows odd text safely', async ({ page }) => {
  await page.goto('/projects/chordsheet');
  await page.locator('#text').fill('G <img/src=x/onerror=document.title="bad"> "hi" &amp; Hm7');
  await expect(page.locator('#sheet .unknown').first()).toBeVisible();
  await expect(page.locator('#sheet img')).toHaveCount(0);
  await expect(page).not.toHaveTitle('bad');
  await page.locator('#text').fill('');
  await expect(bars(page)).toHaveCount(0);
  await expect(page.locator('#play')).toBeDisabled();
});

test('ChordSheet says so when its reader does not download, and recovers', async ({ page }) => {
  await page.route('**/*.wasm', (route) => route.abort());
  await page.goto('/projects/chordsheet');
  await page.locator('#text').fill('C F G');
  await expect(page.locator('#trouble')).toContainText('didn’t download');
  await page.unroute('**/*.wasm');
  await page.locator('#text').fill('C F G C');
  await expect(bars(page)).toHaveCount(4);
  await expect(page.locator('#trouble')).toBeEmpty();
});

test('SlakTrak builds a line of up to eight chords in any key', async ({ page }) => {
  await page.goto('/projects/slaktrak');
  await page.locator('#palette button', { hasText: 'vii°' }).click();
  await expect(bars(page)).toHaveCount(5);
  expect((await said(page)).at(-1)).toBe('F#dim');
  await page.locator('#up').click();
  await page.locator('#up').click();
  await expect(page.locator('#key')).toHaveText('Key of A');
  expect(await said(page)).toEqual(['A', 'F#m', 'D', 'E', 'G#dim']);
  await expect(page.locator('#palette b').first()).toHaveText('A');
  for (let i = 0; i < 3; i++) await page.locator('#palette button').first().click();
  await expect(bars(page)).toHaveCount(8);
  await expect(page.locator('#palette button').first()).toBeDisabled();
  for (let i = 0; i < 8; i++) await page.locator('#undo').click();
  await expect(bars(page)).toHaveCount(0);
  await expect(page.locator('#play')).toBeDisabled();
});

test('the phone menu opens, and closes with Escape', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/');
  const blog = page.getByRole('navigation').getByRole('link', { name: 'Blog' });
  await expect(blog).toBeHidden();
  await page.locator('#burger').click();
  await expect(blog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(blog).toBeHidden();
  await expect(page.locator('#burger')).toBeFocused();
});

test('Copy email copies the address', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await page.locator('#copy').click();
  await expect(page.locator('#copy')).toHaveText('Copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('jk@jksongs.com');
});

test('every chart has 4 bars on a line, on a computer and a phone', async ({ page }) => {
  for (const [path, where] of [['/', '#chart'], ['/projects/chordsheet', '#sheet'], ['/projects/slaktrak', '#sheet']]) {
    await page.goto(path);
    for (const width of [1360, 390]) {
      await page.setViewportSize({ width, height: 900 });
      const lines = await page.locator(`${where} .bars`).evaluateAll((all) => all.map((row) => {
        const tops = [...row.querySelectorAll('.bar')].map((bar) => Math.round(bar.getBoundingClientRect().top));
        return [...new Set(tops)].map((top) => tops.filter((other) => other === top).length);
      }));
      for (const line of lines) for (const [i, count] of line.entries()) expect(count, `${path} at ${width}px`).toBe(i < line.length - 1 ? 4 : count);
      expect(Math.max(...lines.flat()), `${path} at ${width}px`).toBe(4);
    }
  }
});

test('how often a repeat is played stands after its line, inside the page', async ({ page }) => {
  for (const [path, where] of [['/', '#chart'], ['/projects/chordsheet', '#sheet']]) {
    for (const width of [1360, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const places = await page.locator(`${where} .times`).evaluateAll((all) => all.map((times) => {
        const [mark, bar] = [times.getBoundingClientRect(), times.closest('.bar')!.getBoundingClientRect()];
        return { gap: mark.left - bar.right, level: mark.top > bar.top && mark.bottom < bar.bottom, right: mark.right };
      }));
      expect(places.length).toBeGreaterThan(0);
      for (const { gap, level, right } of places) {
        expect(gap, `${path} at ${width}px`).toBeGreaterThanOrEqual(3);
        expect(level).toBe(true);
        expect(right, `${path} at ${width}px`).toBeLessThanOrEqual(width - 8);
      }
    }
  }
});
