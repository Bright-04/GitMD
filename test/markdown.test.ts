import { describe, expect, it } from 'vitest';
import { type Context, renderMarkdown } from '../src/markdown/index.ts';

function render(markdown: string, context: Context = 'readme'): HTMLElement {
  const root = document.createElement('div');
  root.append(renderMarkdown(markdown, context));
  return root;
}

describe('safety', () => {
  it.each([
    '<img src=x onerror=alert(1)>',
    '<svg onload=alert(1)></svg>',
    '<a href="javascript:alert(1)">x</a>',
    '[x](javascript:alert(1))',
    '[x](data:text/html;base64,PHNjcmlwdD4=)',
    '<iframe src="https://example.com"></iframe>',
    '<math><mtext><style><img src=x onerror=alert(1)></style></mtext></math>',
    '<p style="position:fixed;inset:0">x</p>',
    '<form action="https://example.com"><button>x</button></form>',
    '```"><img src=x onerror=alert(1)>\ncode\n```',
    '```js" onclick="alert(1)\ncode\n```',
    '$"><img src=x onerror=alert(1)>$',
    'x[^"><img/src=x/onerror=alert(1)>]\n\n[^"><img/src=x/onerror=alert(1)>]: y',
  ])('leaves nothing that runs or covers the page in %j', (markdown) => {
    const root = render(markdown);
    expect(root.querySelector('script, svg, iframe, form, button, style, math')).toBeNull();
    for (const element of root.querySelectorAll('*')) {
      for (const { name, value } of element.attributes) {
        expect(name).not.toMatch(/^on|^style$/);
        expect(value).not.toMatch(/^(javascript|data):/i);
      }
    }
  });

  it('removes classes that could imitate the app', () => {
    const root = render('<div class="topbar sr-only">x</div>');
    expect(root.querySelector('div')?.className).toBe('sr-only');
  });

  it('prefixes ids, so a document cannot shadow page globals', () => {
    expect(render('<b id="location">x</b>').querySelector('b')?.id).toBe('user-content-location');
  });

  it('keeps typed fields out, but not tasks', () => {
    const root = render('<input type="password">\n\n- [ ] task');
    expect(root.querySelectorAll('input')).toHaveLength(1);
  });

  it('opens other sites in a new tab', () => {
    const [site, section] = render('[a](https://example.com) [b](#b)').querySelectorAll('a');
    expect(site?.target).toBe('_blank');
    expect(site?.rel).toContain('noopener');
    expect(section?.target).toBe('');
  });
});

describe('math', () => {
  const formulas = (markdown: string) =>
    [...render(markdown).querySelectorAll('[data-math]')].map((element) => element.textContent);

  it('leaves prices alone', () => {
    expect(formulas('It costs $5, or $10 for two.')).toEqual([]);
  });

  it('keeps characters that Markdown would otherwise use', () => {
    expect(formulas('$a_1 * b_2 * c_3$ and $a < b$')).toEqual(['$a_1 * b_2 * c_3$', '$a < b$']);
  });

  it('answers quickly for text full of dollars', () => {
    const start = performance.now();
    render('$a\\'.repeat(3000));
    expect(performance.now() - start).toBeLessThan(2000);
  });
});

describe('alerts', () => {
  it('has an icon and a title', () => {
    const title = render('> [!TIP]\n> Text').querySelector('.markdown-alert-tip > p:first-child');
    expect(title?.textContent).toBe('Tip');
    expect(title?.querySelector('svg')).not.toBeNull();
  });

  it('works when the text starts after an empty line', () => {
    const alert = render('> [!TIP]\n>\n> Text').querySelector('.markdown-alert');
    expect(alert?.textContent).toMatch(/Tip\s*Text/);
  });
});

describe('structure for the preview', () => {
  it('keeps the language of a code block', () => {
    const block = render('```TypeScript title="a"\nx\n```').querySelector<HTMLElement>(
      '.highlight',
    );
    expect(block?.dataset.language).toBe('typescript');
  });

  it('notes the source line of each top-level block', () => {
    const lines = render(
      '# One\n\ntwo\n\n- three\n- four\n\n```js\nfive\n```',
    ).querySelectorAll<HTMLElement>('[data-line]');
    expect([...lines].map((element) => element.dataset.line)).toEqual(['0', '2', '4', '7']);
  });
});
