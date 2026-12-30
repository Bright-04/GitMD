import { recall, remember } from '../storage.ts';

const MIN = 20;
const MAX = 80;
const MIDDLE = 50;
const STEP = 5;

/** Lets the divider be dragged, moved with arrow keys, and reset with a double click. */
export function setUpSplitter(divider: HTMLElement): void {
  const workspace = divider.parentElement!;
  let share = MIDDLE;

  const move = (value: number) => {
    share = Math.min(MAX, Math.max(MIN, Math.round(value)));
    workspace.style.setProperty('--split', `${share}%`);
    divider.setAttribute('aria-valuenow', String(share));
  };
  const save = () => remember('split', String(share));

  divider.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    divider.setPointerCapture(event.pointerId);
    divider.focus();
  });
  divider.addEventListener('pointermove', (event) => {
    if (!divider.hasPointerCapture(event.pointerId)) return;
    const { left, width } = workspace.getBoundingClientRect();
    move(((event.clientX - left) / width) * 100);
  });
  divider.addEventListener('lostpointercapture', save);
  divider.addEventListener('dblclick', () => {
    move(MIDDLE);
    save();
  });
  divider.addEventListener('keydown', (event) => {
    const next = {
      ArrowLeft: share - STEP,
      ArrowRight: share + STEP,
      Home: MIN,
      End: MAX,
      Enter: MIDDLE,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    move(next);
    save();
  });

  move(Number(recall('split')) || MIDDLE);
}
