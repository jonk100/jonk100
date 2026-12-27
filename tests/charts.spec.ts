import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const bars = (page: Page, where = '#sheet') => page.locator(`${where} .bar`);
const said = async (page: Page) => (await bars(page).evaluateAll((all) => all.map((bar) => bar.getAttribute('aria-label')))).map((label) => label!.replace(/^Play | ×\d+$/g, ''));

test('the front page chart plays, and stops', async ({ page }) => {
  await page.goto('/');
  const play = page.locator('#play');
  await expect(bars(page, '#chart')).toHaveCount(16);
  await expect(page.locator('#chart .times')).toHaveText('×N');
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
  await page.getByRole('button', { name: 'Play A' }).first().click();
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
  const names = page.getByRole('group', { name: 'Show chords as' });
  await names.getByRole('button', { name: 'Numbers' }).click();
  await expect.poll(() => said(page)).toEqual(['1', '37', '6-', '5/7', '4maj7', '1 5', 'repeat', 'an empty bar']);
  await names.getByRole('button', { name: 'Numerals' }).click();
  await expect.poll(() => said(page)).toEqual(['I', 'III7', 'vi', 'V/7', 'IVmaj7', 'I V', 'repeat', 'an empty bar']);
  await expect(names.locator('[aria-pressed=true]')).toHaveText(['Numerals']);
  await names.getByRole('button', { name: 'Chords' }).click();
  await expect.poll(async () => (await said(page))[0]).toBe('A');
  for (let i = 0; i < 12; i++) await page.locator('#down').click();
  await expect(page.locator('#key')).toHaveText('Key of A');
});

test('a split bar gives every chord its part, in both views', async ({ page }) => {
  await page.goto('/projects/chordsheet');
  await page.locator('#text').fill('G Em|D Em|D|Em Em|D|Em|D\nG__D_Em G_D__Em G_D_Em_ F#m7b5__B7_E\nG_D_r4_Em');
  const parts = (where: string) => page.locator(where).evaluateAll((all) => all.map((bar) => {
    const widths = [...bar.children].map((part) => part.getBoundingClientRect().width);
    return widths.map((width) => Math.round(width / widths.reduce((sum, w) => sum + w, 0) * 100));
  }));
  const third = [33, 33, 33];
  const expected = [[100], [50, 50], third, [25, 25, 25, 25], [50, 25, 25], [25, 50, 25], [25, 25, 50], [50, 25, 25], [25, 25, 25, 25]];
  for (const width of [1360, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [view, bar, letters] of [['Page', '.in-bar', '.in-bar > span > span'], ['Cards', '.inside', '.beat > *']]) {
      await page.getByRole('button', { name: view, exact: true }).click();
      await expect.poll(() => parts(bar), `${view} at ${width}px`).toEqual(expected);
      const gaps = await page.locator(letters).evaluateAll((all) => all.slice(1).flatMap((chord, i) => {
        const [before, here] = [all[i], chord].map((one) => { const range = document.createRange(); range.selectNodeContents(one); return range.getBoundingClientRect(); });
        return Math.abs(before.bottom - here.bottom) < 4 ? [here.left - before.right] : [];
      }));
      expect(Math.min(...gaps), `${view} at ${width}px`).toBeGreaterThan(0);
    }
  }
});

test('a chord with half the bar is as big as one alone, in both views', async ({ page }) => {
  await page.goto('/projects/chordsheet');
  await page.locator('#text').fill('G G_D G__D_Em G_D__Em');
  for (const [view, letters] of [['Page', '.in-bar > span > span'], ['Cards', '.beat > *']]) {
    await page.getByRole('button', { name: view, exact: true }).click();
    const sizes = () => page.locator(letters).evaluateAll((all) => {
      const each = all.map((one) => parseFloat(getComputedStyle(one).fontSize));
      return each.map((size) => (size === each[0] ? 'full' : size < each[0] ? 'small' : 'big'));
    });
    await expect.poll(sizes, view).toEqual(['full', 'full', 'full', 'full', 'small', 'small', 'small', 'full', 'small']);
  }
});

test('Colors gives each step of the key its own color, in both views', async ({ page }) => {
  await page.goto('/projects/chordsheet');
  await page.locator('#text').fill('G Am B7 C D Em F#dim G/B N.C.');
  for (const [view, letters] of [['Page', '.in-bar > span > span'], ['Cards', '.beat > *']]) {
    await page.getByRole('button', { name: view, exact: true }).click();
    const inks = () => page.locator(letters).evaluateAll((all) => all.map((one) => getComputedStyle(one).color));
    await expect.poll(async () => new Set(await inks()).size, view).toBe(1);
    const plain = (await inks())[0];
    await page.locator('#colors').click();
    await expect(page.locator('#colors')).toHaveAttribute('aria-pressed', 'true');
    const colored = await inks();
    expect(new Set(colored.slice(0, 7)).size, view).toBe(7);
    expect(colored[7]).toBe(colored[0]);
    expect(colored[8]).toBe(plain);
    const { violations } = await new AxeBuilder({ page }).include('#try').analyze();
    expect(violations).toEqual([]);
    await page.locator('#colors').click();
  }
});

test('a line holds 4 bars, and a new line of text starts a new one', async ({ page }) => {
  await page.goto('/projects/chordsheet');
  await page.locator('#text').fill('G C D Em G C\nAm');
  const lengths = (row: string) => page.locator(row).evaluateAll((all) => all.map((line) => line.children.length));
  await expect.poll(() => lengths('#sheet .bars')).toEqual([4, 2, 1]);
  await page.getByRole('button', { name: 'Cards' }).click();
  await expect.poll(() => lengths('#sheet .card-row')).toEqual([4, 2, 1]);
});

test('Cards shows how each chord fits the key, plays, and keeps the marks after the line', async ({ page }) => {
  await page.goto('/projects/chordsheet');
  await page.getByRole('button', { name: 'Cards' }).click();
  const cards = page.locator('#sheet .card');
  await expect(cards).toHaveCount(20);
  await expect(page.getByRole('button', { name: 'Page', exact: true })).toHaveAttribute('aria-pressed', 'false');
  for (const width of [1360, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const places = await page.locator('#sheet .times').evaluateAll((all) => all.map((times) => {
      const [mark, card, sheet] = [times, times.closest('.card')!, times.closest('.cards')!].map((one) => one.getBoundingClientRect());
      return mark.left > card.right && mark.right < sheet.right && mark.top > card.top && mark.bottom < card.bottom;
    }));
    expect(places, `at ${width}px`).toEqual([true, true, true]);
  }
  const { violations } = await new AxeBuilder({ page }).include('#try').analyze();
  expect(violations).toEqual([]);
  await page.locator('#play').click();
  await expect(cards.first()).toHaveClass(/\bon\b/);
  await page.locator('#play').click();

  await page.locator('#text').fill('G B7');
  await expect(cards.last()).toHaveAccessibleName('Play B7, outside the key');
  // A numeral takes the place of the name
  await page.getByRole('button', { name: 'Numerals' }).click();
  await expect(cards.last()).toHaveAccessibleName('Play III7, outside the key');
  await expect(cards).toHaveText(['I', 'III7']);
  await page.getByRole('button', { name: 'Page', exact: true }).click();
  await expect(bars(page)).toHaveCount(2);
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
