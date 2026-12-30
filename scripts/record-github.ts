/**
 * Records how GitHub itself renders every sample in test/github.
 * The tests compare GitMD with these files, so run this to pick up changes on GitHub's side.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';

const folder = new URL('../test/github/', import.meta.url);
const token = process.env.GITHUB_TOKEN;

/** GitHub's names for the two contexts: `gfm` for comments, `markdown` for files. */
const modes = { comment: 'gfm', readme: 'markdown' } as const;

async function renderOnGitHub(text: string, mode: string): Promise<string> {
  const response = await fetch('https://api.github.com/markdown', {
    method: 'POST',
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'markdown-fixtures',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify({ text, mode }),
  });
  if (!response.ok) throw new Error(`GitHub answered ${response.status}: ${await response.text()}`);
  // Every answer carries a random run id, which would change the files each time.
  return (await response.text()).replaceAll(/-?\b[0-9a-f]{32}\b/g, '');
}

const samples = (await readdir(folder)).filter((name) => name.endsWith('.md'));

await Promise.all(
  samples.flatMap((sample) =>
    Object.entries(modes).map(async ([context, mode]) => {
      const text = await readFile(new URL(sample, folder), 'utf8');
      const html = await renderOnGitHub(text, mode);
      await writeFile(
        new URL(sample.replace('.md', `.${context}.html`), folder),
        `${html.trim()}\n`,
      );
    }),
  ),
);

console.warn(`Recorded ${samples.length} samples.`);
