import './styles/index.css';
import { Editor } from './editor/editor.ts';
import example from './example.md?raw';
import { exportPage } from './exportPage.ts';
import { download, FileError, readTextFile } from './files.ts';
import type { Context } from './markdown/index.ts';
import { Preview } from './preview/preview.ts';
import { recall, remember } from './storage.ts';
import { setUpChoice, setUpSwitch } from './ui/choice.ts';
import { setUpFileDrop } from './ui/fileDrop.ts';
import { setUpMenu } from './ui/menu.ts';
import { ScrollSync } from './ui/scrollSync.ts';
import { setUpSplitter } from './ui/splitter.ts';
import { setUpTheme } from './ui/theme.ts';
import { Toast } from './ui/toast.ts';

const DEFAULT_NAME = 'README.md';
const SAVE_DELAY = 300;
const SAVED = 'Saved in browser';

const $ = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const element = document.getElementById(id);
  if (!element) throw new Error(`The page has no #${id}.`);
  return element as T;
};

const toast = new Toast($('toast'));
const nameInput = $<HTMLInputElement>('name');
const fileInput = $<HTMLInputElement>('file-input');
const canvas = $('canvas');
const sheet = $('sheet');

// ── Document ────────────────────────────────────────────────────────────────

const preview = new Preview($('preview'), () => scrollSync.follow());

const editor = new Editor({
  parent: $('editor'),
  text: recall('text') ?? example,
  wrap: recall('wrap') !== 'off',
  onChange: (text) => {
    showText(text);
    saveLater();
  },
  onCursor: ({ line, column }) => {
    $('cursor').textContent = `Line ${line}, column ${column}`;
  },
});

const scrollSync = new ScrollSync(editor.view, canvas, preview.element);

function showText(text: string): void {
  preview.update({ markdown: text });
  $('empty').hidden = text.trim() !== '';
  const words = text.match(/\S+/g)?.length ?? 0;
  $('counts').textContent = `${words.toLocaleString('en')} ${words === 1 ? 'word' : 'words'}`;
}

let saveTimer: ReturnType<typeof setTimeout> | undefined;

function save(): void {
  clearTimeout(saveTimer);
  saveTimer = undefined;
  const isSaved = remember('text', editor.text) && remember('name', nameInput.value);
  $('save-state').textContent = isSaved ? SAVED : 'Not saved: storage is full or off';
  $('save-state').toggleAttribute('data-failed', !isSaved);
}

function saveLater(): void {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, SAVE_DELAY);
}

// Closing the page must not lose the last words.
window.addEventListener('pagehide', () => saveTimer && save());

function setName(name: string): void {
  nameInput.value = name;
  showSheetTitle();
}

function fileName(): string {
  return nameInput.value.trim() || DEFAULT_NAME;
}

/** Replaces the document at once and offers the way back, so nothing has to be confirmed. */
function replaceDocument(name: string, text: string, message: string): void {
  const before = { name: nameInput.value, text: editor.text };
  editor.replace(text);
  setName(name);
  save();
  if (before.text.trim() === '' || before.text === text) {
    toast.show(message);
    return;
  }
  toast.show(message, {
    label: 'Undo',
    run: () => {
      editor.replace(before.text);
      setName(before.name);
      save();
      editor.view.focus();
    },
  });
}

nameInput.addEventListener('input', () => {
  showSheetTitle();
  saveLater();
});
nameInput.addEventListener('blur', () => setName(fileName()));

// ── File menu ───────────────────────────────────────────────────────────────

async function openFile(file: File): Promise<void> {
  try {
    replaceDocument(file.name, await readTextFile(file), `Opened ${file.name}`);
  } catch (error) {
    if (!(error instanceof FileError)) throw error;
    toast.show(error.message);
  }
}

const loadExample = () => replaceDocument(DEFAULT_NAME, example, 'Loaded the example');
const chooseFile = () => fileInput.click();

$('open').addEventListener('click', chooseFile);
$('example').addEventListener('click', loadExample);
$('empty-example').addEventListener('click', loadExample);
$('clear').addEventListener('click', () => replaceDocument(DEFAULT_NAME, '', 'Cleared the page'));
fileInput.addEventListener('change', () => {
  const file = fileInput.files?.[0];
  if (file) void openFile(file);
  // Choosing the same file again should work.
  fileInput.value = '';
});
setUpFileDrop($('drop-hint'), (file) => void openFile(file));

// ── Export menu ─────────────────────────────────────────────────────────────

const downloadMarkdown = () => download(fileName(), editor.text, 'text/markdown');

async function copy(text: string, what: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast.show(`Copied ${what}`);
  } catch {
    toast.show('The browser did not allow copying.');
  }
}

$('download-markdown').addEventListener('click', downloadMarkdown);
$('download-html').addEventListener('click', () => {
  const title = fileName().replace(/\.\w+$/, '');
  download(`${title}.html`, exportPage(title, preview.html), 'text/html');
});
$('print').addEventListener('click', () => window.print());
$('copy-markdown').addEventListener('click', () => copy(editor.text, 'Markdown'));
$('copy-html').addEventListener('click', () => copy(preview.html, 'HTML'));

window.addEventListener('keydown', (event) => {
  if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey) return;
  const run = { s: downloadMarkdown, o: chooseFile }[event.key.toLowerCase()];
  if (!run) return;
  event.preventDefault();
  run();
});

// ── View ────────────────────────────────────────────────────────────────────

function showSheetTitle(): void {
  const isReadme = sheet.dataset.context === 'readme';
  $('sheet-title').textContent = isReadme ? fileName() : 'you commented now';
}

setUpTheme($<HTMLButtonElement>('theme'), (theme) => preview.update({ theme }));
setUpChoice<Context>($('context'), 'context', (context) => {
  sheet.dataset.context = context;
  showSheetTitle();
  preview.update({ context });
});
setUpChoice($('view'), 'view', (view) => {
  $('workspace').dataset.view = view;
});
setUpSwitch($<HTMLButtonElement>('wrap'), 'wrap', (isOn) => {
  editor.wrap = isOn;
});
setUpSwitch($<HTMLButtonElement>('sync'), 'sync', (isOn) => {
  scrollSync.isOn = isOn;
  scrollSync.follow();
});
setUpSplitter($('divider'));
setUpMenu($<HTMLButtonElement>('file-button'));
setUpMenu($<HTMLButtonElement>('export-button'));

setName(recall('name') ?? DEFAULT_NAME);
showText(editor.text);
$('save-state').textContent = SAVED;

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('/sw.js');
}
