import type { MarkdownIt } from 'markdown-it';

/** Writes code blocks as GitHub does, and keeps the language for the highlighter. */
export function codeBlocks(md: MarkdownIt): void {
  md.renderer.rules.fence = (tokens, index, _options, _env, self) => {
    const token = tokens[index]!;
    const language = /^\S*/.exec(md.utils.unescapeAll(token.info).trim())![0].toLowerCase();
    const code = md.utils.escapeHtml(token.content);

    if (language === 'math') {
      return `<div data-math="display"${self.renderAttrs(token)}>$$${code.trim()}$$</div>\n`;
    }
    if (language) {
      token.attrSet('class', 'highlight');
      token.attrSet('data-language', language);
      return `<div${self.renderAttrs(token)}><pre>${code.replace(/\n$/, '')}</pre></div>\n`;
    }
    return `<pre${self.renderAttrs(token)}><code>${code}</code></pre>\n`;
  };
}
