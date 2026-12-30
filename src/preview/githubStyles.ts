import documentStyles from 'github-markdown-css/github-markdown.css?inline';
import extras from './extras.css?inline';

const styles = `${documentStyles}\n${extras}`;

// The build removes the space after the colon.
const DARK = /\(prefers-color-scheme:\s*dark\)/g;
const LIGHT = /\(prefers-color-scheme:\s*light\)/g;

/** GitHub's document styles, following the system or fixed to one theme. */
export function githubStyles(theme: 'system' | 'light' | 'dark'): string {
  if (theme === 'system') return styles;
  return styles
    .replaceAll(DARK, theme === 'dark' ? 'all' : 'not all')
    .replaceAll(LIGHT, theme === 'light' ? 'all' : 'not all');
}
