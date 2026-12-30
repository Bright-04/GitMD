import type { EditorView } from '@codemirror/view';
import { type Anchor, translate } from './scrollMap.ts';

type Side = 'editor' | 'preview';

/** Keeps the same part of the document visible on both sides. */
export class ScrollSync {
  isOn = true;
  readonly #view: EditorView;
  readonly #scroller: HTMLElement;
  readonly #content: HTMLElement;
  /** The side in use leads. Without this, both would answer each other's scrolling. */
  #leader: Side = 'editor';

  constructor(view: EditorView, scroller: HTMLElement, content: HTMLElement) {
    this.#view = view;
    this.#scroller = scroller;
    this.#content = content;

    for (const [side, element] of [
      ['editor', view.scrollDOM],
      ['preview', scroller],
    ] as const) {
      for (const type of ['pointerdown', 'wheel', 'touchstart', 'keydown', 'focusin']) {
        element.addEventListener(type, () => (this.#leader = side), { passive: true });
      }
      element.addEventListener('scroll', () => this.#leader === side && this.follow(), {
        passive: true,
      });
    }
  }

  /** Moves the other side to where the leading side is. */
  follow(): void {
    if (!this.isOn) return;
    if (this.#leader === 'editor') this.#movePreview();
    else this.#moveEditor();
  }

  #anchors(): Anchor[] {
    const offset = this.#scroller.scrollTop - this.#scroller.getBoundingClientRect().top;
    const anchors: Anchor[] = [{ line: 0, top: 0 }];
    for (const element of this.#content.querySelectorAll<HTMLElement>('[data-line]')) {
      const line = Number(element.dataset.line);
      const top = element.getBoundingClientRect().top + offset;
      const last = anchors.at(-1)!;
      // Footnotes move to the end, so only lines in reading order can be used.
      if (line > last.line && top > last.top) anchors.push({ line, top });
    }
    const bottom = this.#scroller.scrollHeight;
    anchors.push({
      line: Math.max(this.#view.state.doc.lines, anchors.at(-1)!.line + 1),
      top: bottom,
    });
    return anchors;
  }

  #movePreview(): void {
    const { scrollTop } = this.#view.scrollDOM;
    const height = Math.max(0, scrollTop - this.#view.documentPadding.top);
    const block = this.#view.lineBlockAtHeight(height);
    const line = this.#view.state.doc.lineAt(block.from).number - 1;
    const progress = Math.min(1, (height - block.top) / block.height);
    this.#scroller.scrollTop =
      scrollTop <= 0 ? 0 : translate(this.#anchors(), line + progress, 'line', 'top');
  }

  #moveEditor(): void {
    const { doc } = this.#view.state;
    const position = translate(this.#anchors(), this.#scroller.scrollTop, 'top', 'line');
    const line = Math.min(doc.lines, Math.floor(position) + 1);
    const block = this.#view.lineBlockAt(doc.line(line).from);
    this.#view.scrollDOM.scrollTop =
      this.#scroller.scrollTop <= 0
        ? 0
        : block.top + (position % 1) * block.height + this.#view.documentPadding.top;
  }
}
