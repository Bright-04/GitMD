import { recall, remember } from '../storage.ts';

/** A group of buttons of which one is on. The choice is remembered. */
export function setUpChoice<T extends string>(
  group: HTMLElement,
  key: 'view' | 'context',
  onChange: (value: T) => void,
): void {
  const buttons = [...group.querySelectorAll<HTMLButtonElement>('button[value]')];

  const select = (value: string) => {
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.value === value));
    }
    onChange(value as T);
  };

  for (const button of buttons) {
    button.addEventListener('click', () => {
      remember(key, button.value);
      select(button.value);
    });
  }

  const saved = recall(key);
  const initial =
    buttons.find((button) => button.value === saved) ??
    buttons.find((button) => button.getAttribute('aria-pressed') === 'true');
  if (initial) select(initial.value);
}

/** A button that switches something on and off. The state is remembered. */
export function setUpSwitch(
  button: HTMLButtonElement,
  key: 'wrap' | 'sync',
  onChange: (isOn: boolean) => void,
): void {
  const apply = (isOn: boolean) => {
    button.setAttribute('aria-pressed', String(isOn));
    onChange(isOn);
  };
  button.addEventListener('click', () => {
    const isOn = button.getAttribute('aria-pressed') !== 'true';
    remember(key, isOn ? 'on' : 'off');
    apply(isOn);
  });
  apply(recall(key) !== 'off');
}
