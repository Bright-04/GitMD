interface ToastAction {
  label: string;
  run: () => void;
}

const SHORT = 4_000;
/** Long enough to notice that the wrong file was opened. */
const WITH_ACTION = 10_000;

/** Shows one short message at a time, optionally with an action such as Undo. */
export class Toast {
  readonly #element: HTMLElement;
  #timer: ReturnType<typeof setTimeout> | undefined;
  #duration = SHORT;

  constructor(element: HTMLElement) {
    this.#element = element;
    // It waits while someone is about to use it.
    for (const type of ['pointerenter', 'focusin']) {
      element.addEventListener(type, () => clearTimeout(this.#timer));
    }
    for (const type of ['pointerleave', 'focusout']) {
      element.addEventListener(type, () => this.#hideLater());
    }
  }

  show(message: string, action?: ToastAction): void {
    const text = document.createElement('span');
    text.textContent = message;
    this.#element.replaceChildren(text);

    if (action) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = action.label;
      button.addEventListener('click', () => {
        this.hide();
        action.run();
      });
      this.#element.append(button);
    }

    this.#element.dataset.open = '';
    this.#duration = action ? WITH_ACTION : SHORT;
    this.#hideLater();
  }

  hide(): void {
    clearTimeout(this.#timer);
    delete this.#element.dataset.open;
  }

  #hideLater(): void {
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => this.hide(), this.#duration);
  }
}
