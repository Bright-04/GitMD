import type { MarkdownIt } from 'markdown-it';

const SINGLE = /^~(?![~\s])([^~\n]+?)(?<!\s)~(?!~)/;

/** Adds `~one tilde~` and writes `<del>` as GitHub does; markdown-it knows two tildes and `<s>`. */
export function strikethrough(md: MarkdownIt): void {
  md.inline.ruler.before('strikethrough', 'github_single_tilde', (state, silent) => {
    if (state.src[state.pos] !== '~' || state.src[state.pos - 1] === '~') return false;
    const match = SINGLE.exec(state.src.slice(state.pos, state.posMax));
    if (!match) return false;

    if (!silent) {
      const end = state.posMax;
      state.push('s_open', 's', 1);
      state.pos += 1;
      state.posMax = state.pos + match[1]!.length;
      state.md.inline.tokenize(state);
      state.push('s_close', 's', -1);
      state.pos += 1;
      state.posMax = end;
    } else {
      state.pos += match[0].length;
    }
    return true;
  });

  md.renderer.rules.s_open = () => '<del>';
  md.renderer.rules.s_close = () => '</del>';
}
