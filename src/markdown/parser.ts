import createMarkdownIt, { type MarkdownIt } from 'markdown-it';
import { full as emoji } from 'markdown-it-emoji';
import footnotes from 'markdown-it-footnote';
import { alerts } from './rules/alerts.ts';
import { autolinks } from './rules/autolinks.ts';
import { codeBlocks } from './rules/codeBlocks.ts';
import { footnoteMarkup } from './rules/footnoteMarkup.ts';
import { headingIds } from './rules/headingIds.ts';
import { math } from './rules/math.ts';
import { sourceLines } from './rules/sourceLines.ts';
import { strikethrough } from './rules/strikethrough.ts';
import { tableAlignment } from './rules/tableAlignment.ts';
import { tagFilter } from './rules/tagFilter.ts';
import { taskLists } from './rules/taskLists.ts';

/** Where the text will be shown. GitHub treats comments and files such as a README differently. */
export type Context = 'readme' | 'comment';

export function createParser(context: Context): MarkdownIt {
  const parser =
    // Comments keep single line breaks, files join the lines.
    createMarkdownIt({ html: true, linkify: true, breaks: context === 'comment' })
      // GitHub knows names like :rocket:, but leaves smileys like :) alone.
      .use(emoji, { shortcuts: {} })
      .use(footnotes)
      .use(footnoteMarkup)
      .use(autolinks)
      .use(strikethrough)
      .use(math)
      .use(codeBlocks)
      .use(tagFilter)
      .use(alerts)
      .use(taskLists)
      .use(tableAlignment)
      .use(sourceLines);

  // Headings in comments cannot be linked to.
  return context === 'readme' ? parser.use(headingIds) : parser;
}
