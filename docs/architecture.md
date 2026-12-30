# Architecture

GitMD is a static page. Everything happens in the browser, and Cloudflare Pages only serves files.

## From text to preview

```mermaid
graph TD
  T[Text] -->|markdown-it and GitHub's rules| H[HTML]
  H -->|DOMPurify| S[Safe HTML]
  S -->|starry-night, KaTeX, Mermaid| D[Finished document]
  D -->|only changed blocks| P[Preview]
```

1. **Parse.** `src/markdown/rules` has one small file for each thing GitHub does differently from markdown-it.
2. **Sanitize.** Everything unsafe is removed in one place, with GitHub's own list of allowed tags. Later steps add only the output of trusted renderers.
3. **Render code, math and diagrams.** These libraries are large, so each loads when a document first needs it. Until then the source is visible. Results are reused while their source stays the same.
4. **Update.** Blocks that did not change stay in the page. Images do not reload, and opened details stay open.

## Decisions

**markdown-it instead of marked or remark.** It follows CommonMark, its rules can be replaced one by one, and it knows the source line of each block, which scrolling both sides together needs.

**Recorded answers instead of a written specification.** GitHub's specification does not cover alerts, math or footnotes. The API is the only complete reference. Its answers are stored, so tests are fast and work offline, and a weekly run notices changes. For files, the API leaves out alerts, task lists and math, so those are compared as comments.

**The comparison ignores what a reader cannot see.** `test/simplify.ts` removes GitHub's internal wrappers and attributes from both sides. Text, structure, links, ids and alignment have to match exactly.

**starry-night for code.** It uses the same grammars and class names as GitHub, so GitHub's stylesheet colours it without changes.

**MathML for math.** Browsers draw it themselves. It needs no fonts or styles, so an exported page stays a single file.

**No framework.** The page has a fixed set of controls and one live area. Small modules around the browser's own popovers, buttons and events are enough.

**Undo instead of confirmation.** Opening a file, loading the example and clearing the page happen at once and can be undone, from the message or with the editor's own undo.

**A strict content security policy.** Scripts load only from the site itself. Inline styles are allowed, because the editor and Mermaid create them, and the sanitizer removes those written in a document. Images may come from any secure address, since READMEs use them.

## Delivery

Each pull request runs lint, types, unit tests, a build, and browser tests in Chromium and Firefox. On `main`, the same checks run again, then the site is uploaded to Cloudflare Pages, and the last step confirms that the live page serves the new version.

The service worker stores the app after the first visit. The page itself is always requested from the network first, so a release shows up at once. File names in `/assets` contain a hash of their content, so stored copies never go stale. A missing file gets a real 404 page. Without one, Cloudflare Pages would answer with the start page, and a browser could keep that in place of a script.
