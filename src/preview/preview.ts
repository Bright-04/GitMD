import { type Context, renderMarkdown } from '../markdown/index.ts';
import { drawDiagrams } from './diagrams.ts';
import { highlightCode } from './highlight.ts';
import { LiveContent } from './liveContent.ts';
import { renderMath } from './math.ts';

interface PreviewState {
  markdown: string;
  context: Context;
  theme: 'light' | 'dark';
}

/** Shows Markdown the way GitHub would. */
export class Preview {
  readonly element: HTMLElement;
  readonly #content: LiveContent;
  readonly #onUpdate: () => void;
  #state: PreviewState = { markdown: '', context: 'readme', theme: 'light' };
  #timer: ReturnType<typeof setTimeout> | undefined;
  #lastDuration = 0;

  constructor(element: HTMLElement, onUpdate: () => void) {
    this.element = element;
    this.#content = new LiveContent(element);
    this.#onUpdate = onUpdate;
    element.addEventListener('click', (event) => this.#followSectionLink(event));
  }

  /** Long documents take longer to render, so they wait for a longer pause in typing. */
  update(change: Partial<PreviewState>): void {
    Object.assign(this.#state, change);
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => this.#render(), Math.min(this.#lastDuration * 2, 400));
  }

  /** The document's HTML without marks that only the app needs. */
  get html(): string {
    return this.element.innerHTML.replaceAll(/ data-(?:line|language|math)="[^"]*"/g, '');
  }

  #render(): void {
    const start = performance.now();
    const { markdown, context, theme } = this.#state;
    const refresh = () => this.update({});

    const fragment = renderMarkdown(markdown, context);
    drawDiagrams(fragment, theme, refresh);
    highlightCode(fragment, refresh);
    renderMath(fragment, refresh);
    this.#content.update(fragment);

    this.#lastDuration = performance.now() - start;
    this.#onUpdate();
  }

  /** Ids carry GitHub's prefix, so links to sections need it too. */
  #followSectionLink(event: MouseEvent): void {
    const link = (event.target as Element).closest('a[href^="#"]');
    if (!link) return;
    event.preventDefault();
    const id = decodeURIComponent(link.getAttribute('href')!.slice(1)).replace(
      /^user-content-/,
      '',
    );
    const target = this.element.querySelector(`#${CSS.escape(`user-content-${id}`)}`);
    target?.scrollIntoView({ block: 'start' });
  }
}
