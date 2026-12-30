import { githubStyles } from './preview/githubStyles.ts';

const LAYOUT = `
body { margin: 0; }
.markdown-body { box-sizing: border-box; min-height: 100vh; max-width: 980px; margin: 0 auto; padding: 45px; }
@media (max-width: 767px) { .markdown-body { padding: 15px; } }
@media (prefers-color-scheme: dark) { body { background: #0d1117; } }
`;

const escapeHtml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

/** A complete page that needs no other file and follows the reader's light or dark theme. */
export function exportPage(title: string, html: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>${githubStyles('system')}${LAYOUT}</style>
</head>
<body>
<article class="markdown-body">
${html}
</article>
</body>
</html>
`;
}
