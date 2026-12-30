import type { MarkdownIt } from 'markdown-it';

/** Links bare addresses only where GitHub does: with a protocol, with `www.`, or as an email. */
export function autolinks(md: MarkdownIt): void {
  md.linkify.set({ fuzzyLink: false, fuzzyIP: false, fuzzyEmail: true });
  md.linkify.add('www.', {
    validate: (text, position) =>
      /^[\w-]+(\.[\w-]+)+(\/[^\s<]*[^\s<.,:;!?'")\]*_~])?/.exec(text.slice(position))?.[0].length ??
      0,
    normalize: (match) => {
      match.url = `http://${match.url}`;
    },
  });
}
