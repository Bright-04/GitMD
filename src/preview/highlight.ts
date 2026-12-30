import { lazy } from './lazy.ts';

const loadHighlighter = lazy(async () => (await import('./highlighter.ts')).createHighlighter());

let known = new Map<string, DocumentFragment>();

/** Colours code blocks with the grammars GitHub uses. Blocks that did not change are reused. */
export function highlightCode(fragment: DocumentFragment, onReady: () => void): void {
  const blocks = fragment.querySelectorAll<HTMLElement>('.highlight[data-language]');
  if (blocks.length === 0) return;
  const highlight = loadHighlighter(onReady);
  if (!highlight) return;

  const used = new Map<string, DocumentFragment>();
  for (const block of blocks) {
    const pre = block.querySelector('pre');
    if (!pre) continue;
    const code = pre.textContent;
    const language = block.dataset.language ?? '';
    const key = `${language}\n${code}`;
    const colored = used.get(key) ?? known.get(key) ?? highlight(code, language);
    if (!colored) continue;
    used.set(key, colored);
    pre.replaceChildren(colored.cloneNode(true));
  }
  known = used;
}
