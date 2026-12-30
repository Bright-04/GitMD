import { expect, test } from './app.ts';

test('draws everything in the example', async ({ app }) => {
  await expect(app.preview.locator('.markdown-alert-tip')).toBeVisible();
  await expect(app.preview.locator('.highlight .pl-k').first()).toBeVisible();
  await expect(app.preview.locator('math')).toHaveCount(2);
  await expect(app.preview.locator('.diagram svg')).toBeVisible();
});

test('shows line breaks as a README and as a comment', async ({ app }) => {
  await app.write('one\ntwo');
  await expect(app.preview.locator('p')).toHaveCount(1);
  await expect(app.preview.locator('br')).toHaveCount(0);
  await app.button('Comment').click();
  await expect(app.preview.locator('br')).toHaveCount(1);
  await expect(app.page.locator('#sheet-title')).toHaveText('you commented now');
});

test('explains a broken diagram and recovers', async ({ app }) => {
  await app.write('```mermaid\ngraph LR\n  A --> \n```');
  await expect(app.preview.locator('.render-error')).toContainText('This diagram cannot be drawn.');
  await app.write('```mermaid\ngraph LR\n  A --> B\n```');
  await expect(app.preview.locator('.diagram svg')).toBeVisible();
  await expect(app.preview.locator('.render-error')).toHaveCount(0);
});

test('keeps details open while the text around them changes', async ({ app, page }) => {
  const details = '<details>\n<summary>More</summary>\n\nHidden\n\n</details>';
  await app.write(`one\n\n${details}`);
  await app.preview.locator('summary').click();
  await expect(app.preview.getByText('Hidden')).toBeVisible();
  await app.editor.press('ControlOrMeta+Home');
  await page.keyboard.type('New and ');
  await expect(app.preview.getByText('New and one')).toBeVisible();
  await expect(app.preview.getByText('Hidden')).toBeVisible();
});

test('follows links to sections and footnotes', async ({ app, page }) => {
  const filler = 'text\n\n'.repeat(80);
  await app.write(`[Go](#far-away) and a note[^1]\n\n${filler}## Far away\n\n[^1]: The note.`);
  await app.preview.getByRole('link', { name: 'Go' }).click();
  await expect(app.preview.getByRole('heading', { name: 'Far away' })).toBeInViewport();
  await app.preview.getByRole('link', { name: 'Back to reference 1' }).click();
  await expect(app.preview.getByRole('link', { name: 'Go' })).toBeInViewport();
  expect(new URL(page.url()).hash).toBe('');
});

test('runs nothing that a document contains', async ({ app, page }) => {
  await app.write(
    '<img src="data:," onerror="window.hacked = true"><script>window.hacked = true</script>\n\n[x](javascript:window.hacked=true)\n\nend',
  );
  await expect(app.preview.getByText('end')).toBeVisible();
  expect(await page.evaluate(() => 'hacked' in window)).toBe(false);
});

test('scrolls both sides together', async ({ app, page }) => {
  const sections = Array.from({ length: 60 }, (_, i) => `## Section ${i + 1}\n\nText\n`);
  await app.write(sections.join('\n'));
  await expect(app.preview.getByRole('heading', { name: 'Section 60' })).toBeAttached();

  await app.canvas.hover();
  await page.mouse.wheel(0, 1500);
  const scroller = page.locator('.cm-scroller');
  await expect.poll(() => scroller.evaluate((e) => e.scrollTop)).toBeGreaterThan(300);

  await scroller.hover();
  await page.mouse.wheel(0, -10_000);
  await expect.poll(() => app.canvas.evaluate((e) => e.scrollTop)).toBe(0);

  await app.button('Scroll together').click();
  await scroller.hover();
  await page.mouse.wheel(0, 1500);
  await expect.poll(() => scroller.evaluate((e) => e.scrollTop)).toBeGreaterThan(300);
  expect(await app.canvas.evaluate((e) => e.scrollTop)).toBe(0);
});
