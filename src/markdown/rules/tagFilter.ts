import type { MarkdownIt } from 'markdown-it';

/** Tags the GitHub Flavored Markdown spec shows as text instead of removing. */
const DISALLOWED =
  /<(?=\/?(?:title|textarea|style|xmp|iframe|noembed|noframes|script|plaintext)(?:[\s/>]|$))/gi;

export function tagFilter(md: MarkdownIt): void {
  for (const type of ['html_block', 'html_inline'] as const) {
    md.renderer.rules[type] = (tokens, index) => tokens[index]!.content.replace(DISALLOWED, '&lt;');
  }
}
