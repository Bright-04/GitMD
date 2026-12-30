import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './app.ts';

test('moves the divider with the mouse and the keyboard', async ({ app, page }) => {
  const divider = page.getByRole('separator', { name: 'Editor width' });
  const pane = page.getByRole('region', { name: 'Editor', exact: true });
  const width = async () => (await pane.boundingBox())!.width;
  const start = await width();

  const box = (await divider.boundingBox())!;
  await page.mouse.move(box.x, box.y + 200);
  await page.mouse.down();
  await page.mouse.move(box.x - 200, box.y + 200, { steps: 4 });
  await page.mouse.up();
  await expect.poll(width).toBeLessThan(start - 150);

  const dragged = await width();
  await divider.press('ArrowRight');
  await expect.poll(width).toBeGreaterThan(dragged);
  const kept = await width();
  await page.reload();
  await expect.poll(width).toBe(kept);
  await divider.press('Enter');
  await expect.poll(width).toBe(start);
  await expect(app.editor).toBeVisible();
});

test('shows the real state of line wrapping', async ({ app, page }) => {
  await app.write('word '.repeat(200));
  const wraps = () =>
    page.locator('.cm-scroller').evaluate((element) => element.scrollWidth <= element.clientWidth);
  const button = app.button('Wrap lines');
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  expect(await wraps()).toBe(true);
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  expect(await wraps()).toBe(false);
});

test('follows the system theme until another is chosen', async ({ app, page }) => {
  const root = page.locator('html');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(root).toHaveAttribute('data-theme', 'light');

  await app.button('Switch to dark theme').click();
  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(app.preview).toHaveCSS('color', 'rgb(240, 246, 252)');
});

test('works from the keyboard', async ({ app, page }) => {
  await app.button('File').press('Enter');
  await expect(page.getByRole('menuitem', { name: 'Open file' })).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByRole('menuitem', { name: 'Clear the page' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(app.button('File')).toBeFocused();

  // Tab indents, so there has to be another way out of the editor.
  await app.editor.focus();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Tab');
  await expect(app.editor).not.toBeFocused();
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`has no accessibility problems in the ${colorScheme} theme`, async ({ app, page }) => {
    await page.emulateMedia({ colorScheme });
    await expect(app.preview.locator('.diagram svg')).toBeVisible();
    await expect(app.preview.locator('.pl-k').first()).toBeVisible();
    const { violations } = await new AxeBuilder({ page })
      // The document's colours are GitHub's, and matching them is the point.
      .exclude('#preview')
      // The editor's scroller moves with the text field inside it, which has the focus.
      .disableRules('scrollable-region-focusable')
      .analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])).toEqual([]);
  });
}

for (const width of [320, 375, 768, 1024]) {
  test(`fits a screen ${width} pixels wide`, async ({ app, page }) => {
    await page.setViewportSize({ width, height: 700 });
    await expect(app.editor).toBeVisible();
    const overflow = () =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
    expect(await overflow()).toBe(0);
    await app.button('Preview').click();
    await expect(app.preview.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(app.editor).toBeHidden();
    expect(await overflow()).toBe(0);
    for (const name of ['File', 'Export', 'Comment'])
      await expect(app.button(name)).toBeInViewport({ ratio: 1 });
  });
}

test('answers a missing file with an error, never with the start page', async ({ request }) => {
  for (const path of ['/assets/missing.js', '/missing']) {
    expect((await request.get(path)).status()).toBe(404);
  }
});
