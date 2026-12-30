<div align="center">

<img src="docs/images/logo.svg" width="80" alt="">

# GitMD

**See your Markdown the way GitHub will show it, before you push.**

A Markdown editor in the browser whose preview is tested against GitHub's own renderer.<br>
No account, no server, and it keeps working offline.

[![Open GitMD](https://img.shields.io/badge/Open_the_app-gitmd--app.pages.dev-15803d?style=for-the-badge)](https://gitmd-app.pages.dev)

[![CI](https://github.com/Bright-04/GitMD/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Bright-04/GitMD/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-15803d)](LICENSE)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646cff?logo=vite&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-2ead33)
![Cloudflare Pages](https://img.shields.io/badge/Cloudflare_Pages-f38020?logo=cloudflare&logoColor=white)

<img src="docs/images/hero.png" width="860" alt="GitMD on a laptop with editor and preview side by side, and on a phone showing the preview in the dark theme">

</div>

## Overview

Most Markdown previews are close to GitHub, but not the same. Line breaks appear where GitHub joins the lines, `> [!NOTE]` stays a plain quote, and a price like $5 turns into a formula. The difference shows up after the push.

GitMD treats "looks the same on GitHub" as something to test. GitHub's Markdown API renders a set of samples, the results are stored in this repository, and every change has to match them.

## Features

| | |
|---|---|
| **GitHub's Markdown** | Alerts, task lists, footnotes, tables, emoji names, math and Mermaid diagrams |
| **README or comment** | GitHub treats line breaks differently in each, and one switch shows both |
| **GitHub's colours** | Code is highlighted with the grammars GitHub uses, in light and dark |
| **Safe drafts** | Text is saved as you type, and opening a file or clearing the page can be undone |
| **Scrolls together** | Both sides stay on the same part of the document |
| **Export** | Markdown, a web page in a single file, PDF, or HTML to paste |
| **Works offline** | One visit is enough, except for kinds of diagrams you have not used yet |
| **Private** | Nothing is uploaded. Text stays in the browser |

<table>
  <tr>
    <td><img src="docs/images/comment.png" alt="The same text shown as a GitHub comment, with its line breaks kept"></td>
    <td><img src="docs/images/dark.png" alt="GitMD in the dark theme"></td>
  </tr>
  <tr>
    <td align="center"><b>As a comment</b><br>Line breaks stay, headings are smaller</td>
    <td align="center"><b>Dark theme</b><br>Follows the system until you choose</td>
  </tr>
</table>

## Tested against GitHub

```mermaid
graph LR
  S[Markdown samples] --> A[GitHub Markdown API] --> R[Recorded HTML]
  S --> G[GitMD]
  R --> C{Same for a reader?}
  G --> C
```

| Check | What it covers |
|---|---|
| **Comparison with GitHub** | 13 samples, as comments and as files, down to which characters may stand next to a formula |
| **Safety** | Scripts, event handlers and unsafe links in a document never run |
| **Browser tests** | The complete app in Chromium and Firefox, with the security headers of the live site |
| **Accessibility** | Automated axe checks in both themes, and use by keyboard alone |
| **Weekly comparison** | GitHub renders the samples again, so a change on its side is noticed |

Every release has to pass the first four.

GitMD cannot know what depends on a repository: mentions, issue numbers, commit links, and images with a relative path.

## Built with

| Layer | Technology |
|---|---|
| Interface | TypeScript without a framework, Vite, CodeMirror 6 |
| Rendering | markdown-it with rules for GitHub, DOMPurify, starry-night, KaTeX, Mermaid |
| Quality | Vitest, Playwright, axe, Biome |
| Delivery | GitHub Actions, Cloudflare Pages |

[Architecture](docs/architecture.md) explains how text becomes a preview and why these parts were chosen.

## Development

Requires Node.js 24.

```bash
npm ci
npm run dev
```

| Command | Purpose |
|---|---|
| `npm run lint` | Style and static checks |
| `npm test` | Unit tests and the comparison with GitHub |
| `npm run test:e2e` | Browser tests in Chromium and Firefox |
| `npm run build` | Type check and production build |
| `npm run fixtures` | Ask GitHub to render the samples again |
| `npm run capture` | Take the pictures of this page again |

```
src/markdown/   Markdown to safe HTML, one file per GitHub rule
src/preview/    code, math, diagrams and updating the page
src/editor/     the text editor
src/ui/         theme, menus, divider, scrolling
test/github/    samples and what GitHub makes of them
e2e/            browser tests
```

## License

Released under the [MIT License](LICENSE). Includes [IBM Plex Sans](https://github.com/IBM/plex) and [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) (OFL-1.1), and icons from [Feather](https://feathericons.com) and [Octicons](https://primer.style/octicons) (MIT).
