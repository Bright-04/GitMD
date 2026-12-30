import type { MarkdownIt } from 'markdown-it';

/** Notes the source line of every top-level block, which keeps both panes scrolled together. */
export function sourceLines(md: MarkdownIt): void {
  md.core.ruler.push('source_lines', ({ tokens }) => {
    for (const token of tokens) {
      if (token.level === 0 && token.nesting >= 0 && token.map && token.type !== 'html_block') {
        token.attrSet('data-line', String(token.map[0]));
      }
    }
  });
}
