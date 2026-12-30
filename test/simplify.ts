/** Attributes that change what a reader sees or where a link goes. Everything else is ignored. */
const MEANINGFUL = new Set([
  'align',
  'alt',
  'checked',
  'class',
  'disabled',
  'height',
  'href',
  'id',
  'open',
  'src',
  'title',
  'type',
  'width',
]);

/** Classes that github-markdown-css styles. */
const STYLED = /^(markdown-alert.*|task-list-item.*|contains-task-list|footnotes|sr-only)$/;

/**
 * Reduces HTML from GitHub or GitMD to what a reader notices, so the two can be compared as text.
 * It drops wrappers and attributes that GitHub needs only for its own pages.
 */
export function simplify(html: string | DocumentFragment): string {
  const root = document.createElement('div');
  if (typeof html === 'string') root.innerHTML = html;
  else root.append(html.cloneNode(true));

  for (const icon of root.querySelectorAll('svg, a.anchor')) {
    // GitHub puts the id on the permalink, and GitMD on the heading. Both are valid targets.
    if (icon.matches('.anchor')) icon.previousElementSibling?.setAttribute('id', icon.id);
    icon.remove();
  }
  // Images go through GitHub's proxy and link to themselves.
  for (const image of root.querySelectorAll('img[data-canonical-src]')) {
    image.setAttribute('src', image.getAttribute('data-canonical-src') ?? '');
    const link = image.parentElement;
    if (link?.matches('a[href^="https://camo."]')) link.replaceWith(image);
  }
  // GitHub adds a paragraph around images written as HTML.
  for (const image of root.querySelectorAll('p > img:only-child')) {
    if (image.parentElement?.textContent === '') image.parentElement.replaceWith(image);
  }
  // Colours have their own tests.
  for (const code of root.querySelectorAll('.highlight pre'))
    code.replaceChildren(code.textContent);
  for (const wrapper of root.querySelectorAll(
    'math-renderer, [data-math], .markdown-heading, markdown-accessiblity-table',
  )) {
    wrapper.replaceWith(...wrapper.childNodes);
  }

  for (const element of root.querySelectorAll('*')) {
    for (const { name, value } of [...element.attributes]) {
      if (!MEANINGFUL.has(name)) element.removeAttribute(name);
      if (name === 'class') {
        const kept = value.split(/\s+/).filter((token) => STYLED.test(token));
        if (kept.length) element.className = kept.join(' ');
        else element.removeAttribute('class');
      }
      if (name === 'id' || name === 'href') {
        element.setAttribute(name, value.replace('user-content-', ''));
      }
    }
    if (element.id === '') element.removeAttribute('id');
    // Attribute order says nothing.
    const sorted = [...element.attributes].sort((a, b) => a.name.localeCompare(b.name));
    for (const { name } of sorted) element.removeAttribute(name);
    for (const { name, value } of sorted) element.setAttribute(name, value);
  }

  root.normalize();
  return root.innerHTML
    .replaceAll(
      /\s*(<\/?(?:p|div|ul|ol|li|h[1-6]|blockquote|table|thead|tbody|tr|th|td|section|details|summary|pre)\b[^>]*>)\s*/g,
      '\n$1\n',
    )
    .replaceAll(/<br>\s*/g, '<br>')
    .replaceAll(/\n+/g, '\n')
    .trim();
}
