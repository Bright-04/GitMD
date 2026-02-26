/* GitMD app.js
   - marked  : GFM parsing
   - DOMPurify: HTML sanitization
   - highlight.js: syntax highlighting
*/

// ── Sample content ─────────────────────────────────────────────────────────
const SAMPLE = `# Welcome to GitMD

A live, privacy-friendly **GitHub-style Markdown previewer** that runs entirely in your browser.

## Features

- Live split-screen preview
- GitHub Flavored Markdown (GFM) support
- Syntax-highlighted code blocks
- Drag & drop or upload \`.md\` files
- Download / Export / Copy utilities
- Dark & light theme
- Auto-saves your last draft

## Code Example

\`\`\`js
function greet(name) {
  return \`Hello, \${name}!\`;
}
console.log(greet("GitMD"));
\`\`\`

## Table

| Feature         | Status  |
|-----------------|---------|
| GFM Tables      | ✅ Yes  |
| Task Lists      | ✅ Yes  |
| Strikethrough   | ✅ Yes  |
| Syntax Highlight| ✅ Yes  |

## Task List

- [x] Static, no backend required
- [x] Works offline
- [ ] Your next great document

> Drop a \`.md\` file onto the editor, or use the toolbar to get started.
`;

// ── Element references ──────────────────────────────────────────────────────
const editor      = document.getElementById("editor");
const preview     = document.getElementById("preview");
const fileInput   = document.getElementById("fileInput");
const loadSample  = document.getElementById("loadSample");
const clearEditor = document.getElementById("clearEditor");
const copyHtml    = document.getElementById("copyHtml");
const downloadMd  = document.getElementById("downloadMd");
const exportHtml  = document.getElementById("exportHtml");
const copyMd      = document.getElementById("copyMd");
const toggleWrap  = document.getElementById("toggleWrap");
const themeToggle = document.getElementById("themeToggle");
const dropHint    = document.getElementById("dropHint");
const toastEl     = document.getElementById("toast");
const statusWords = document.getElementById("statusWords");
const statusChars = document.getElementById("statusChars");
const statusLines = document.getElementById("statusLines");
const statusSave  = document.getElementById("statusSave");
const editorStats = document.getElementById("editorStats");

// ── marked configuration ────────────────────────────────────────────────────
marked.setOptions({
gfm:       true,
breaks:    true,
headerIds: true,
mangle:    false,
smartLists: true,
});

// ── Syntax highlighting ─────────────────────────────────────────────────────
function highlightCodeBlocks(el) {
el.querySelectorAll("pre code").forEach((block) => {
try { hljs.highlightElement(block); } catch (e) { /* ignore */ }
});
}

// ── Render ──────────────────────────────────────────────────────────────────
function renderMarkdown(md) {
const raw   = marked.parse(md || "");
const clean = DOMPurify.sanitize(raw, { USE_PROFILES: { html: true } });
preview.innerHTML = clean;
highlightCodeBlocks(preview);
}

// ── Status bar update ───────────────────────────────────────────────────────
function updateStatus() {
const text  = editor.value;
const lines = text === "" ? 0 : text.split("\n").length;
const chars = text.length;
const words = text.trim() === "" ? 0 : text.trim().split(/\s+/).length;

if (statusWords) statusWords.textContent = words + " word" + (words !== 1 ? "s" : "");
if (statusChars) statusChars.textContent = chars.toLocaleString() + " char" + (chars !== 1 ? "s" : "");
if (statusLines) statusLines.textContent = lines + " line" + (lines !== 1 ? "s" : "");
if (editorStats) editorStats.textContent = words + " words \u00b7 " + chars + " chars";
}

// ── Toast notification ──────────────────────────────────────────────────────
let toastTimeout = null;
function showToast(message, duration = 2000) {
if (!toastEl) return;
toastEl.textContent = message;
toastEl.classList.add("show");
clearTimeout(toastTimeout);
toastTimeout = setTimeout(() => {
toastEl.classList.remove("show");
}, duration);
}

// ── Persist ─────────────────────────────────────────────────────────────────
function saveState() {
try {
localStorage.setItem("gitmd:last", editor.value);
if (statusSave) {
statusSave.textContent = "Saved";
setTimeout(() => { if (statusSave) statusSave.textContent = "Autosaved"; }, 1500);
}
} catch (e) { /* ignore */ }
}

function restoreState() {
const saved = localStorage.getItem("gitmd:last");
editor.value = saved !== null ? saved : SAMPLE;
}

// ── Theme ────────────────────────────────────────────────────────────────────
function applyTheme(dark) {
document.documentElement.dataset.theme = dark ? "dark" : "light";
const hljsLink = document.getElementById("hljs-theme");
if (hljsLink) {
hljsLink.href = dark
? "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.8.0/styles/atom-one-dark.min.css"
: "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.8.0/styles/github.min.css";
}
try { localStorage.setItem("gitmd:theme", dark ? "dark" : "light"); } catch (e) { /* ignore */ }
// re-highlight after theme swap
highlightCodeBlocks(preview);
}

function loadTheme() {
const saved = localStorage.getItem("gitmd:theme");
const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
const dark = saved ? saved === "dark" : prefersDark;
applyTheme(dark);
}

themeToggle.addEventListener("click", () => {
const isDark = document.documentElement.dataset.theme === "dark";
applyTheme(!isDark);
});

// ── Debounced render + save ─────────────────────────────────────────────────
let raf = null;
function scheduleRender() {
if (raf) cancelAnimationFrame(raf);
raf = requestAnimationFrame(() => {
renderMarkdown(editor.value);
updateStatus();
saveState();
raf = null;
});
}

// ── File input ──────────────────────────────────────────────────────────────
fileInput.addEventListener("change", (e) => {
const f = e.target.files && e.target.files[0];
if (!f) return;
const reader = new FileReader();
reader.onload = () => {
editor.value = reader.result;
scheduleRender();
};
reader.readAsText(f);
e.target.value = "";
});

// ── Drag & Drop ──────────────────────────────────────────────────────────────
["dragenter", "dragover"].forEach((ev) => {
document.addEventListener(ev, (e) => {
e.preventDefault();
dropHint.classList.add("visible");
}, false);
});

["dragleave", "drop"].forEach((ev) => {
document.addEventListener(ev, (e) => {
e.preventDefault();
dropHint.classList.remove("visible");
}, false);
});

document.addEventListener("drop", (e) => {
const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
if (!f) return;
const reader = new FileReader();
reader.onload = () => {
editor.value = reader.result;
scheduleRender();
};
reader.readAsText(f);
});

// ── Toolbar actions ─────────────────────────────────────────────────────────
loadSample.addEventListener("click", () => {
editor.value = SAMPLE;
scheduleRender();
editor.focus();
});

clearEditor.addEventListener("click", () => {
if (editor.value && !confirm("Clear the editor? This cannot be undone.")) return;
editor.value = "";
scheduleRender();
editor.focus();
});

downloadMd.addEventListener("click", () => {
const blob = new Blob([editor.value], { type: "text/markdown;charset=utf-8" });
const url  = URL.createObjectURL(blob);
const a    = document.createElement("a");
a.href     = url;
a.download = "document.md";
document.body.appendChild(a);
a.click();
a.remove();
URL.revokeObjectURL(url);
showToast("Downloaded document.md");
});

exportHtml.addEventListener("click", () => {
const isDark = document.documentElement.dataset.theme === "dark";
const themeHref = isDark
? "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.8.0/styles/atom-one-dark.min.css"
: "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.8.0/styles/github.min.css";
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Exported from GitMD</title>
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/github-markdown-css/5.2.0/github-markdown-light.min.css">
<link rel="stylesheet" href="${themeHref}">
<style>body{padding:2rem;max-width:900px;margin:0 auto;}.markdown-body{background:transparent}</style>
</head>
<body>
<article class="markdown-body">${preview.innerHTML}</article>
</body>
</html>`;
const blob = new Blob([html], { type: "text/html;charset=utf-8" });
const url  = URL.createObjectURL(blob);
const a    = document.createElement("a");
a.href     = url;
a.download = "export.html";
document.body.appendChild(a);
a.click();
a.remove();
URL.revokeObjectURL(url);
showToast("Exported export.html");
});

copyHtml.addEventListener("click", async () => {
try {
await navigator.clipboard.writeText(preview.innerHTML);
showToast("HTML copied to clipboard");
} catch (e) {
showToast("Copy failed — try again");
}
});

copyMd.addEventListener("click", async () => {
try {
await navigator.clipboard.writeText(editor.value);
showToast("Markdown copied to clipboard");
} catch (e) {
showToast("Copy failed — try again");
}
});

toggleWrap.addEventListener("click", () => {
const isWrap = editor.classList.toggle("wrap-on");
if (isWrap) {
editor.classList.remove("wrap-off");
} else {
editor.classList.add("wrap-off");
}
toggleWrap.setAttribute("aria-pressed", String(isWrap));
toggleWrap.querySelector(".btn-label").textContent = isWrap ? "Wrap: On" : "Wrap";
});

// ── Keyboard shortcuts ───────────────────────────────────────────────────────
document.addEventListener("keydown", (e) => {
const mod = e.ctrlKey || e.metaKey;

// Ctrl/Cmd+S : save
if (mod && e.key.toLowerCase() === "s") {
e.preventDefault();
saveState();
showToast("Saved to browser storage");
}

// Ctrl/Cmd+L : load sample
if (mod && e.key.toLowerCase() === "l") {
e.preventDefault();
editor.value = SAMPLE;
scheduleRender();
}

// Tab key in editor: insert spaces instead of changing focus
if (e.target === editor && e.key === "Tab") {
e.preventDefault();
const start = editor.selectionStart;
const end   = editor.selectionEnd;
editor.value = editor.value.substring(0, start) + "  " + editor.value.substring(end);
editor.selectionStart = editor.selectionEnd = start + 2;
scheduleRender();
}
});

// ── Editor input ─────────────────────────────────────────────────────────────
editor.addEventListener("input", scheduleRender);

// ── File label keyboard support ───────────────────────────────────────────────
document.querySelectorAll("label[for='fileInput']").forEach((lbl) => {
lbl.addEventListener("keydown", (e) => {
if (e.key === "Enter" || e.key === " ") {
e.preventDefault();
fileInput.click();
}
});
});

// ── System theme change ───────────────────────────────────────────────────────
if (window.matchMedia) {
window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
// Only follow system if user hasn't manually chosen
if (!localStorage.getItem("gitmd:theme")) {
applyTheme(e.matches);
}
});
}

// ── Init ─────────────────────────────────────────────────────────────────────
loadTheme();
restoreState();
scheduleRender();

// Small public API for testing
window.GitMD = { renderMarkdown, restoreState, saveState, showToast };
