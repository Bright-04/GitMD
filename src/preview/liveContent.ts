const LINES = / data-line="\d+"/g;

/**
 * Shows new content while keeping every block that did not change.
 * Images do not reload, opened details stay open and selected text stays selected.
 */
export class LiveContent {
  readonly #root: HTMLElement;
  #keys: string[] = [];

  constructor(root: HTMLElement) {
    this.#root = root;
  }

  update(fragment: DocumentFragment): void {
    const next = [...fragment.children];
    // Moving a block to another line does not change it.
    const keys = next.map((element) => element.outerHTML.replace(LINES, ''));
    const current = [...this.#root.children];

    const limit = Math.min(keys.length, this.#keys.length);
    let start = 0;
    while (start < limit && keys[start] === this.#keys[start]) start++;
    let end = 0;
    while (end < limit - start && keys.at(-1 - end) === this.#keys.at(-1 - end)) end++;

    for (const element of current.slice(start, current.length - end)) element.remove();
    const rest = end > 0 ? current[current.length - end]! : null;
    for (const element of next.slice(start, next.length - end))
      this.#root.insertBefore(element, rest);

    for (let index = 0; index < end; index++) {
      copyLines(next.at(-1 - index)!, current.at(-1 - index)!);
    }
    this.#keys = keys;
  }
}

function copyLines(from: Element, to: Element): void {
  const lines = (element: Element) =>
    [element, ...element.querySelectorAll('[data-line]')].filter((e) =>
      e.hasAttribute('data-line'),
    );
  const targets = lines(to);
  lines(from).forEach((source, index) => {
    targets[index]?.setAttribute('data-line', source.getAttribute('data-line')!);
  });
}
