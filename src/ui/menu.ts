const GAP = 6;

/** Adds position and arrow keys to a menu. The browser itself opens, closes and layers it. */
export function setUpMenu(button: HTMLButtonElement): void {
  const menu = button.popoverTargetElement as HTMLElement;
  const items = [...menu.querySelectorAll<HTMLElement>('[role="menuitem"]')];

  menu.addEventListener('toggle', (event) => {
    const isOpen = (event as ToggleEvent).newState === 'open';
    button.setAttribute('aria-expanded', String(isOpen));
    if (!isOpen) return;
    const anchor = button.getBoundingClientRect();
    menu.style.top = `${anchor.bottom + GAP}px`;
    menu.style.left = `${Math.max(GAP, anchor.right - menu.offsetWidth)}px`;
    items[0]?.focus();
  });

  menu.addEventListener('keydown', (event) => {
    const index = items.indexOf(document.activeElement as HTMLElement);
    const next = {
      ArrowDown: (index + 1) % items.length,
      ArrowUp: (index - 1 + items.length) % items.length,
      Home: 0,
      End: items.length - 1,
    }[event.key];
    if (next !== undefined) {
      event.preventDefault();
      items[next]?.focus();
    }
    if (event.key === 'Tab') menu.hidePopover();
  });

  menu.addEventListener('click', (event) => {
    if ((event.target as Element).closest('[role="menuitem"]')) menu.hidePopover();
  });
}
