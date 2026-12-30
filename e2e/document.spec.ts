import { readFile } from 'node:fs/promises';
import { expect, test } from './app.ts';

test('keeps the text and its name after a reload', async ({ app, page }) => {
  await app.write('# My draft');
  await app.name.fill('notes.md');
  await page.reload();
  await expect(app.editor).toHaveText('# My draft');
  await expect(app.name).toHaveValue('notes.md');
});

test('brings the draft back after opening a file', async ({ app }) => {
  await app.write('my precious draft');
  await app.open('other.md', '# Other');
  await expect(app.preview.getByRole('heading', { name: 'Other' })).toBeVisible();
  await expect(app.name).toHaveValue('other.md');

  await app.toast.getByRole('button', { name: 'Undo' }).click();
  await expect(app.editor).toHaveText('my precious draft');
  await expect(app.name).toHaveValue('README.md');
});

for (const item of ['Load the example', 'Clear the page']) {
  test(`brings the draft back after "${item}"`, async ({ app, page }) => {
    await app.write('my precious draft');
    await app.choose('File', item);
    await expect(app.editor).not.toHaveText('my precious draft');
    await app.toast.getByRole('button', { name: 'Undo' }).click();
    await page.reload();
    await expect(app.editor).toHaveText('my precious draft');
  });
}

test('undoes an opened file with the keyboard too', async ({ app }) => {
  await app.write('my precious draft');
  await app.open('other.md', '# Other');
  await expect(app.editor).toHaveText('# Other');
  await app.editor.press('ControlOrMeta+z');
  await expect(app.editor).toHaveText('my precious draft');
});

test('opens a dropped file and refuses one that is not text', async ({ app, page }) => {
  const drop = (name: string, bytes: number[]) =>
    page.evaluate(
      ([fileName, content]) => {
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(new File([new Uint8Array(content)], fileName));
        document
          .querySelector('.cm-content')
          ?.dispatchEvent(new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true }));
      },
      [name, bytes] as const,
    );

  await drop('dropped.md', [...Buffer.from('# Dropped')]);
  await expect(app.editor).toHaveText('# Dropped');
  await drop('photo.png', [0x89, 0x50, 0xff, 0xfe]);
  await expect(app.toast).toHaveText('photo.png is not a text file.');
  await expect(app.editor).toHaveText('# Dropped');
});

test('downloads the Markdown under its name with Ctrl+S', async ({ app, page }) => {
  await app.write('# Saved');
  await app.name.fill('guide.md');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    app.editor.press('ControlOrMeta+s'),
  ]);
  expect(download.suggestedFilename()).toBe('guide.md');
  expect(await readFile(await download.path(), 'utf8')).toBe('# Saved');
});

test('exports a page that needs no other file', async ({ app, browser, page }) => {
  await app.write('# Title\n\n> [!NOTE]\n> Text\n\n```js\nconst a = 1;\n```\n\n$x^2$');
  await expect(app.preview.locator('.pl-k').first()).toBeVisible();
  await expect(app.preview.locator('math')).toHaveCount(1);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    app.choose('Export', 'Download web page'),
  ]);
  expect(download.suggestedFilename()).toBe('README.html');
  const html = await readFile(await download.path(), 'utf8');

  const reader = await browser.newPage();
  const requests: string[] = [];
  reader.on('request', (request) => requests.push(request.url()));
  await reader.setContent(html);
  await expect(reader.getByRole('heading', { name: 'Title' })).toBeVisible();
  await expect(reader.locator('.pl-k').first()).not.toHaveCSS('color', 'rgb(31, 35, 40)');
  expect(requests).toEqual([]);
  await reader.close();
});

test('works without a connection after one visit', async ({ app, context, page }) => {
  await expect(app.preview.locator('.diagram svg')).toBeVisible();
  // Storing happens in the background, so wait until everything the page used is there.
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const urls = performance.getEntriesByType('resource').map((entry) => entry.name);
        const assets = urls.filter((url) => url.includes('/assets/'));
        const stored = await Promise.all(assets.map((url) => caches.match(url)));
        return assets.length > 0 && stored.every(Boolean);
      }),
    )
    .toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(app.preview.locator('.diagram svg')).toBeVisible();
  await app.write('```js\nconst a = 1;\n```\n\n$x^2$');
  await expect(app.preview.locator('.pl-k').first()).toBeVisible();
  await expect(app.preview.locator('math')).toHaveCount(1);
});
