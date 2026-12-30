import { githubStyles } from '../preview/githubStyles.ts';
import { recall, remember } from '../storage.ts';

export type Theme = 'light' | 'dark';

/**
 * Follows the system until someone chooses the other theme.
 * Choosing the system's theme again returns to following it.
 */
export function setUpTheme(button: HTMLButtonElement, onChange: (theme: Theme) => void): void {
  const system = matchMedia('(prefers-color-scheme: dark)');
  const documentStyles = document.head.appendChild(document.createElement('style'));
  const systemTheme = (): Theme => (system.matches ? 'dark' : 'light');

  const current = (): Theme => {
    const choice = recall('theme');
    return choice === 'light' || choice === 'dark' ? choice : systemTheme();
  };

  const apply = () => {
    const theme = current();
    document.documentElement.dataset.theme = theme;
    documentStyles.textContent = githubStyles(theme);
    button.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`);
    onChange(theme);
  };

  button.addEventListener('click', () => {
    const next = current() === 'dark' ? 'light' : 'dark';
    remember('theme', next === systemTheme() ? null : next);
    apply();
  });
  system.addEventListener('change', apply);
  apply();
}
