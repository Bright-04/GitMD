import type { MarkdownIt } from 'markdown-it';

interface FootnoteMeta {
  id: number;
  subId: number;
  label?: string;
}

/** Gives the output of markdown-it-footnote the ids and markup that GitHub uses. */
export function footnoteMarkup(md: MarkdownIt): void {
  const name = ({ id, label }: FootnoteMeta) =>
    md.utils.escapeHtml(encodeURI(label ?? `${id + 1}`));
  const reference = (meta: FootnoteMeta) =>
    name(meta) + (meta.subId > 0 ? `-${meta.subId + 1}` : '');
  const metaAt = (tokens: { meta: unknown }[], index: number) =>
    tokens[index]!.meta as FootnoteMeta;

  Object.assign(md.renderer.rules, {
    footnote_ref: (tokens, index) => {
      const meta = metaAt(tokens, index);
      return `<sup><a href="#fn-${name(meta)}" id="fnref-${reference(meta)}" data-footnote-ref>${meta.id + 1}</a></sup>`;
    },
    footnote_block_open: () =>
      '<section class="footnotes" data-footnotes><h2 id="footnote-label" class="sr-only">Footnotes</h2>\n<ol>\n',
    footnote_block_close: () => '</ol>\n</section>\n',
    footnote_open: (tokens, index) => `<li id="fn-${name(metaAt(tokens, index))}">`,
    footnote_close: () => '</li>\n',
    footnote_anchor: (tokens, index) => {
      const meta = metaAt(tokens, index);
      const count = meta.subId > 0 ? `<sup>${meta.subId + 1}</sup>` : '';
      const label = `Back to reference ${meta.id + 1}${meta.subId > 0 ? `-${meta.subId + 1}` : ''}`;
      return ` <a href="#fnref-${reference(meta)}" class="data-footnote-backref" aria-label="${label}">↩${count}</a>`;
    },
  } satisfies MarkdownIt['renderer']['rules']);
}
