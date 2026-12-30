import GithubSlugger from 'github-slugger';
import type { MarkdownIt } from 'markdown-it';

/** Gives headings the ids that links like `#getting-started` point to on GitHub. */
export function headingIds(md: MarkdownIt): void {
  md.core.ruler.push('github_heading_ids', ({ tokens }) => {
    const slugger = new GithubSlugger();
    tokens.forEach((token, index) => {
      if (token.type !== 'heading_open') return;
      const text = (tokens[index + 1]?.children ?? [])
        // An emoji counts with its name, so ":rocket: Start" becomes "rocket-start".
        .map((child) =>
          child.type === 'emoji' ? child.markup : child.type === 'html_inline' ? '' : child.content,
        )
        .join('');
      token.attrSet('id', slugger.slug(text));
    });
  });
}
