import { test as base, expect, type Locator, type Page } from '@playwright/test';

/** The parts of GitMD that tests use, found the way a person would find them. */
export class App {
  readonly editor: Locator;
  readonly preview: Locator;
  readonly canvas: Locator;
  readonly name: Locator;
  readonly toast: Locator;

  constructor(readonly page: Page) {
    this.editor = page.getByRole('textbox', { name: 'Markdown' });
    this.preview = page.locator('#preview');
    this.canvas = page.getByRole('region', { name: 'Rendered document' });
    this.name = page.getByRole('textbox', { name: 'File name' });
    this.toast = page.locator('#toast');
  }

  button(name: string): Locator {
    return this.page.getByRole('button', { name, exact: true });
  }

  async choose(menu: 'File' | 'Export', item: string): Promise<void> {
    await this.button(menu).click();
    await this.page.getByRole('menuitem', { name: item }).click();
  }

  async write(text: string): Promise<void> {
    await this.editor.press('ControlOrMeta+a');
    await this.editor.press('Delete');
    await expect(this.page.locator('.cm-placeholder')).toBeVisible();
    await this.page.keyboard.insertText(text);
  }

  async open(name: string, text: string | Buffer): Promise<void> {
    const buffer = Buffer.from(text);
    await this.page
      .locator('#file-input')
      .setInputFiles({ name, mimeType: 'text/markdown', buffer });
  }
}

/** Starts every test on the page, and fails it if the browser reports an error or a blocked file. */
export const test = base.extend<{ app: App }>({
  app: async ({ page }, use) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => {
      // Firefox reports files that were still loading when a test reloads the page.
      const isInterrupted = message.text().includes('A ServiceWorker intercepted the request');
      if (message.type() === 'error' && !isInterrupted) problems.push(message.text());
    });
    await page.goto('/');
    await use(new App(page));
    expect(problems).toEqual([]);
  },
});

export { expect };
