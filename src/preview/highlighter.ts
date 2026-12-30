import { common, createStarryNight } from '@wooorm/starry-night';
import dockerfile from '@wooorm/starry-night/source.dockerfile';
import powershell from '@wooorm/starry-night/source.powershell';
import toml from '@wooorm/starry-night/source.toml';
import { toDom } from 'hast-util-to-dom';
import wasmUrl from 'vscode-oniguruma/release/onig.wasm?url';

export type Highlight = (code: string, language: string) => DocumentFragment | undefined;

export async function createHighlighter(): Promise<Highlight> {
  const starryNight = await createStarryNight([...common, dockerfile, powershell, toml], {
    // The default address is another website, which would break offline use.
    getOnigurumaUrlFetch: () => new URL(wasmUrl, location.href),
  });

  return (code, language) => {
    const scope = starryNight.flagToScope(language);
    return scope
      ? (toDom(starryNight.highlight(code, scope), { fragment: true }) as DocumentFragment)
      : undefined;
  };
}
