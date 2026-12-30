import DOMPurify from 'dompurify';

/** The tags GitHub keeps, from the allowlist of its html-pipeline project, and `input` for tasks. */
const TAGS =
  'a abbr b bdo blockquote br caption cite code dd del details dfn div dl dt em figcaption figure h1 h2 h3 h4 h5 h6 hr i img input ins kbd li mark ol p picture pre q rp rt ruby s samp section small source span strike strong sub summary sup table tbody td tfoot th thead time tr tt ul var wbr'.split(
    ' ',
  );

const ATTRIBUTES =
  'align alt aria-hidden aria-label checked cite class colspan datetime dir disabled height href id lang media name open rowspan sizes span src srcset start title type valign width'.split(
    ' ',
  );

/** Classes made by our own rules. Any other could borrow the look of the app around the preview. */
const CLASSES =
  /^(markdown-alert(-\w+)?|task-list-item(-checkbox)?|contains-task-list|footnotes|data-footnote-backref|sr-only|highlight)$/;

const purifier = DOMPurify(window);

purifier.addHook('uponSanitizeAttribute', (_element, attribute) => {
  if (attribute.attrName !== 'class') return;
  attribute.attrValue = attribute.attrValue
    .split(/\s+/)
    .filter((name) => CLASSES.test(name))
    .join(' ');
  attribute.keepAttr = attribute.attrValue !== '';
});

purifier.addHook('afterSanitizeAttributes', (element) => {
  // The only control GitHub shows is the checkbox of a task.
  if (element.matches('input:not([type="checkbox"][disabled])')) element.remove();
  // Pages opened from the preview must not replace the editor.
  if (element.matches('a[href]:not([href^="#"])')) {
    element.setAttribute('target', '_blank');
    element.setAttribute('rel', 'noopener noreferrer nofollow');
  }
});

/** Everything unsafe leaves here. Later steps only add output of renderers we trust. */
export function sanitize(html: string): DocumentFragment {
  const fragment = purifier.sanitize(html, {
    ALLOWED_TAGS: TAGS,
    ALLOWED_ATTR: ATTRIBUTES,
    // Prefixes ids with "user-content-", like GitHub, so they cannot shadow page globals.
    SANITIZE_NAMED_PROPS: true,
    RETURN_DOM_FRAGMENT: true,
  }) as DocumentFragment;

  // A link that lost its unsafe address is only text.
  for (const link of fragment.querySelectorAll('a:not([href], [id], [name])')) {
    link.replaceWith(...link.childNodes);
  }
  return fragment;
}
