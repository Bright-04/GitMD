import type { MarkdownIt } from 'markdown-it';

/** Aligns cells with the `align` attribute, as GitHub does. The sanitizer removes inline styles. */
export function tableAlignment(md: MarkdownIt): void {
  md.core.ruler.after('block', 'table_alignment', ({ tokens }) => {
    for (const token of tokens) {
      if (token.type !== 'th_open' && token.type !== 'td_open') continue;
      const align = /text-align:(\w+)/.exec(String(token.attrGet('style')))?.[1];
      if (align) token.attrs = [['align', align]];
    }
  });
}
