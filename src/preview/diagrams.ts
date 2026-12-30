import { lazy } from './lazy.ts';

type Result = { svg: string } | { error: string };

const loadMermaid = lazy(async () => (await import('mermaid')).default);

const results = new Map<string, Result>();
const pending = new Set<string>();
/** The last good drawing at each position, shown while an edited one is being drawn. */
const lastGood = new Map<number, string>();
let queue = Promise.resolve();
let count = 0;

/** Draws Mermaid blocks. A diagram with a mistake shows the message above its source. */
export function drawDiagrams(
  fragment: DocumentFragment,
  theme: 'light' | 'dark',
  onReady: () => void,
): void {
  const blocks = fragment.querySelectorAll<HTMLElement>('.highlight[data-language="mermaid"]');
  if (blocks.length === 0) return;
  const mermaid = loadMermaid(onReady);
  if (!mermaid) return;

  const draw = async (key: string, source: string): Promise<Result> => {
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      suppressErrorRendering: true,
      theme: theme === 'dark' ? 'dark' : 'default',
    });
    try {
      const { svg } = await mermaid.render(`diagram-${++count}`, source);
      return { svg };
    } catch (error) {
      return { error: error instanceof Error ? error.message : 'The diagram has an error.' };
    } finally {
      pending.delete(key);
    }
  };

  const seen = new Map<string, number>();
  const used = new Set<string>();
  blocks.forEach((block, position) => {
    const source = block.textContent;
    // Ids inside a drawing must be unique, so equal diagrams are drawn separately.
    const repeat = seen.get(source) ?? 0;
    seen.set(source, repeat + 1);
    const key = `${theme}\n${repeat}\n${source}`;
    used.add(key);

    const result = results.get(key);
    if (!result && !pending.has(key)) {
      pending.add(key);
      queue = queue.then(async () => {
        results.set(key, await draw(key, source));
        onReady();
      });
    }

    if (result && 'error' in result) {
      const message = document.createElement('p');
      message.className = 'render-error';
      message.textContent = `This diagram cannot be drawn. ${result.error.split('\n')[0]}`;
      block.prepend(message);
      return;
    }
    if (result) lastGood.set(position, result.svg);
    const svg = result?.svg ?? lastGood.get(position);
    if (svg) {
      block.className = 'diagram';
      block.innerHTML = svg;
    }
  });

  for (const key of results.keys()) if (!used.has(key)) results.delete(key);
}
