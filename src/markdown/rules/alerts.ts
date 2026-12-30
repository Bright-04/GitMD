import type { MarkdownIt } from 'markdown-it';

const MARKER = /^\[!(note|tip|important|warning|caution)\][ \t]*(?:\n|$)/i;

/** Turns top-level quotes that start with a line like `[!NOTE]` into GitHub's alerts. */
export function alerts(md: MarkdownIt): void {
  md.core.ruler.after('block', 'github_alerts', ({ tokens, Token }) => {
    for (let index = 0; index < tokens.length; index++) {
      const open = tokens[index]!;
      if (open.type !== 'blockquote_open' || open.level !== 0) continue;

      const inline = tokens[index + 2];
      const kind = inline?.type === 'inline' && MARKER.exec(inline.content)?.[1]?.toLowerCase();
      const end = tokens.findIndex(
        (t, at) => at > index && t.type === 'blockquote_close' && t.level === 0,
      );
      if (!inline || !kind) continue;

      inline.content = inline.content.replace(MARKER, '');
      const isMarkerOnly = inline.content === '';
      // A marker with nothing below it stays a quote.
      if (isMarkerOnly && end === index + 4) {
        inline.content = `[!${kind.toUpperCase()}]`;
        continue;
      }

      for (const token of [open, tokens[end]!]) token.tag = 'div';
      open.attrSet('class', `markdown-alert markdown-alert-${kind}`);

      const title = new Token('html_block', '', 0);
      const label = kind[0]!.toUpperCase() + kind.slice(1);
      title.content = `<p class="markdown-alert-title">${label}</p>\n`;
      tokens.splice(index + 1, isMarkerOnly ? 3 : 0, title);
    }
  });
}
