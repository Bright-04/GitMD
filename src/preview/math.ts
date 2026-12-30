import { lazy } from './lazy.ts';

const loadKatex = lazy(async () => (await import('katex')).default);

/** Renders math as MathML, which browsers and exported pages show without extra fonts or styles. */
export function renderMath(fragment: DocumentFragment, onReady: () => void): void {
  const formulas = fragment.querySelectorAll<HTMLElement>('[data-math]');
  if (formulas.length === 0) return;
  const katex = loadKatex(onReady);
  if (!katex) return;

  for (const element of formulas) {
    const displayMode = element.dataset.math === 'display';
    const source = element.textContent.replace(/^\${1,2}|\${1,2}$/g, '');
    try {
      element.innerHTML = katex.renderToString(source, { displayMode, output: 'mathml' });
    } catch (error) {
      element.classList.add('render-error');
      element.title = error instanceof Error ? error.message : 'This formula has an error.';
    }
  }
}
