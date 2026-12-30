/** Takes the pictures of the README from the built app. Run `npm run build` first. */
import { mkdir } from 'node:fs/promises';
import { type Browser, chromium, type Page } from '@playwright/test';
import { preview } from 'vite';

const folder = new URL('../docs/images/', import.meta.url);
const file = (name: string) =>
  decodeURIComponent(new URL(name, folder).pathname).replace(/^\/(\w:)/, '$1');

interface Shot {
  width: number;
  height: number;
  colorScheme: 'light' | 'dark';
  prepare?: (page: Page) => Promise<void>;
}

const server = await preview({ preview: { port: 4179, strictPort: true } });
const browser = await chromium.launch();
await mkdir(folder, { recursive: true });

const click = (name: string) => (page: Page) =>
  page.getByRole('button', { name, exact: true }).click();

async function capture(
  from: Browser,
  { width, height, colorScheme, prepare }: Shot,
): Promise<string> {
  const page = await from.newPage({
    viewport: { width, height },
    colorScheme,
    deviceScaleFactor: 2,
  });
  await page.goto('http://localhost:4179');
  await prepare?.(page);
  await page.locator('#preview .diagram svg').waitFor({ state: 'attached' });
  await page.locator('#preview .pl-k').first().waitFor({ state: 'attached' });
  await page.waitForTimeout(300);
  const image = await page.screenshot();
  await page.close();
  return `data:image/png;base64,${image.toString('base64')}`;
}

const [laptop, phone, dark, comment] = await Promise.all([
  capture(browser, { width: 1280, height: 800, colorScheme: 'light' }),
  capture(browser, { width: 390, height: 844, colorScheme: 'dark', prepare: click('Preview') }),
  capture(browser, { width: 1100, height: 720, colorScheme: 'dark' }),
  capture(browser, { width: 1100, height: 720, colorScheme: 'light', prepare: click('Comment') }),
]);

async function compose(name: string, width: number, height: number, body: string): Promise<void> {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1.5 });
  await page.setContent(`<style>
    * { box-sizing: border-box; }
    body { position: relative; margin: 0; width: ${width}px; height: ${height}px; overflow: hidden; }
    .stage { position: absolute; inset: 0; border-radius: 24px; background:
      radial-gradient(60% 80% at 78% 12%, #14532d 0, transparent 70%), #0f172a; }
    img { display: block; width: 100%; }
    .laptop { position: absolute; left: 76px; top: 56px; width: 960px; }
    .lid { padding: 14px 14px 16px; border-radius: 20px 20px 0 0; background: #05070c;
      box-shadow: 0 0 0 1.5px #475569, 0 40px 80px rgb(0 0 0 / 45%); }
    .lid img { border-radius: 6px; }
    .base { height: 18px; margin: 0 -56px; border-radius: 3px 3px 16px 16px;
      background: linear-gradient(#cbd5e1, #64748b); }
    .base::before { display: block; width: 150px; height: 8px; margin: auto; border-radius: 0 0 8px 8px;
      background: #64748b; content: ''; }
    .phone { position: absolute; right: 64px; bottom: 44px; width: 232px; padding: 9px; border-radius: 36px;
      background: #05070c; box-shadow: 0 0 0 1.5px #64748b, 0 30px 60px rgb(0 0 0 / 60%); }
    .phone img { border-radius: 28px; }
    .window { overflow: hidden; margin: 1px; border-radius: 12px; box-shadow: 0 0 0 1px #64748b80; }
  </style>${body}`);
  await page.waitForTimeout(200);
  await page.screenshot({ path: file(name), omitBackground: true });
  await page.close();
}

await Promise.all([
  compose(
    'hero.png',
    1240,
    760,
    `<div class="stage"></div>
     <div class="laptop"><div class="lid"><img src="${laptop}"></div><div class="base"></div></div>
     <div class="phone"><img src="${phone}"></div>`,
  ),
  compose('dark.png', 802, 527, `<div class="window"><img src="${dark}"></div>`),
  compose('comment.png', 802, 527, `<div class="window"><img src="${comment}"></div>`),
]);

await browser.close();
await server.close();
