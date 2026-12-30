import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { type Context, renderMarkdown } from '../src/markdown/index.ts';
import { simplify } from './simplify.ts';

const folder = join(import.meta.dirname, 'github');
const read = (name: string) => readFileSync(join(folder, name), 'utf8');
const samples = readdirSync(folder)
  .filter((name) => name.endsWith('.md'))
  .map((name) => name.replace('.md', ''));

function expectSameAsGitHub(sample: string, context: Context) {
  const ours = renderMarkdown(read(`${sample}.md`), context);
  expect(simplify(ours)).toBe(simplify(read(`${sample}.${context}.html`)));
}

describe('comments render as they do on GitHub', () => {
  it.each(samples)('%s', (sample) => expectSameAsGitHub(sample, 'comment'));
});

/*
 * For files, GitHub's API leaves out alerts, task lists and math, although github.com shows them.
 * The samples below are free of those, so they can be compared.
 */
describe('README files render as they do on GitHub', () => {
  it.each(['headings', 'line-breaks', 'emoji', 'tables', 'links', 'html', 'code', 'text'])(
    '%s',
    (sample) => expectSameAsGitHub(sample, 'readme'),
  );
});
