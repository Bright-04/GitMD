import { decorate } from './decorate.ts';
import { type Context, createParser } from './parser.ts';
import { sanitize } from './sanitize.ts';

export type { Context };

const parsers = {
  readme: createParser('readme'),
  comment: createParser('comment'),
};

/**
 * Turns Markdown into safe HTML with the structure GitHub gives it.
 *
 * Code, math and diagrams are left as marked-up source: `src/preview` renders those.
 */
export function renderMarkdown(markdown: string, context: Context): DocumentFragment {
  const fragment = sanitize(parsers[context].render(markdown));
  decorate(fragment);
  return fragment;
}
