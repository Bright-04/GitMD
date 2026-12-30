import type { MarkdownIt } from 'markdown-it';

/*
 * These rules follow what GitHub does, see test/github/dollars.md. The dollars must touch the
 * formula and no word or number may follow, which keeps prices like "$5 and $10" as text.
 * GitHub reads the escaped form `\$x\$` as math too.
 */
const BEFORE = /(?:^|[\s(`]|\*\*|~~)$/;
const DISPLAY = /^\$\$(?!\$)([\s\S]+?)\$\$/;
const BACKTICKS = /^\$`([^`]+)`\$/;
const INLINE = /^(?:\$|\\\$)(?![\s$`])((?:\\[^$]|[^\\$])*?)(?<!\s)(?:\$|\\\$)(?![\w$])/;

/** Finds math in text and marks it, with its source, for the math renderer. */
export function math(md: MarkdownIt): void {
  md.inline.ruler.before('escape', 'github_math', (state, silent) => {
    const start = state.src[state.pos];
    if (start !== '$' && !(start === '\\' && state.src[state.pos + 1] === '$')) return false;
    if (!BEFORE.test(state.src.slice(Math.max(0, state.pos - 2), state.pos))) return false;

    const rest = state.src.slice(state.pos, state.posMax);
    const display = DISPLAY.exec(rest);
    const match = display ?? BACKTICKS.exec(rest) ?? INLINE.exec(rest);
    if (!match) return false;

    if (!silent) {
      const token = state.push('math', 'span', 0);
      token.content = match[1]!;
      token.info = display ? 'display' : 'inline';
    }
    state.pos += match[0].length;
    return true;
  });

  md.renderer.rules.math = (tokens, index) => {
    const { content, info } = tokens[index]!;
    const fence = info === 'display' ? '$$' : '$';
    return `<span data-math="${info}">${fence}${md.utils.escapeHtml(content)}${fence}</span>`;
  };
}
