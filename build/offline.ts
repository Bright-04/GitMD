import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import type { Plugin, Rolldown } from 'vite';

/** Drawing diagrams takes over a hundred files, so they are stored when first used. */
const ON_FIRST_USE = /node_modules\/mermaid\//;
const FONTS_FOR_OTHER_SCRIPTS = /-(?:cyrillic|greek|vietnamese|latin-ext)[^/]*\.woff2$/;

/** Writes the service worker with the list of files that the page needs without a connection. */
export function offline(): Plugin {
  return {
    name: 'gitmd-offline',
    apply: 'build',
    async generateBundle(_options, bundle) {
      const files = ['/', '/icon.svg', '/manifest.webmanifest', ...filesToStore(bundle)];
      const source = await readFile(new URL('./sw.js', import.meta.url), 'utf8');
      // File names contain a hash of their content. Only the page itself needs one here.
      const page = bundle['index.html'];
      const version = createHash('sha256')
        .update(JSON.stringify(files))
        .update(page?.type === 'asset' ? page.source : '')
        .digest('hex')
        .slice(0, 12);
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: source
          .replace("'__VERSION__'", JSON.stringify(version))
          .replace("['__FILES__']", JSON.stringify(files)),
      });
    },
  };
}

function filesToStore(bundle: Rolldown.OutputBundle): string[] {
  const chunks = Object.values(bundle).filter((file) => file.type === 'chunk');
  const reached = new Set<string>();

  const visit = (name: string) => {
    const chunk = chunks.find((candidate) => candidate.fileName === name);
    if (!chunk || reached.has(name) || ON_FIRST_USE.test(chunk.facadeModuleId ?? '')) return;
    reached.add(name);
    for (const next of [...chunk.imports, ...chunk.dynamicImports]) visit(next);
  };
  for (const chunk of chunks) if (chunk.isEntry) visit(chunk.fileName);

  const assets = Object.values(bundle)
    .filter((file) => file.type === 'asset')
    .map((file) => file.fileName)
    .filter((name) => /\.(css|wasm|woff2)$/.test(name) && !FONTS_FOR_OTHER_SCRIPTS.test(name));

  return [...reached, ...assets].sort().map((name) => `/${name}`);
}
