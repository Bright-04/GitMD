import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
  isolateHistory,
} from '@codemirror/commands';
import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { highlightSelectionMatches, search, searchKeymap } from '@codemirror/search';
import { Compartment, type EditorState } from '@codemirror/state';
import {
  drawSelection,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
  placeholder,
} from '@codemirror/view';
import { theme } from './theme.ts';

interface EditorOptions {
  parent: HTMLElement;
  text: string;
  wrap: boolean;
  onChange: (text: string) => void;
  onCursor: (position: { line: number; column: number }) => void;
}

export class Editor {
  readonly view: EditorView;
  readonly #wrap = new Compartment();

  constructor({ parent, text, wrap, onChange, onCursor }: EditorOptions) {
    const reportCursor = (state: EditorState) => {
      const { head } = state.selection.main;
      const line = state.doc.lineAt(head);
      onCursor({ line: line.number, column: head - line.from + 1 });
    };

    this.view = new EditorView({
      parent,
      doc: text,
      extensions: [
        lineNumbers(),
        history(),
        drawSelection(),
        highlightActiveLine(),
        highlightActiveLineGutter(),
        highlightSelectionMatches(),
        search({ top: true }),
        markdown({ base: markdownLanguage }),
        placeholder('Write Markdown, or drop a file here'),
        theme,
        this.#wrap.of(wrap ? EditorView.lineWrapping : []),
        // Tab indents. Escape and then Tab leaves the editor, for people who use only the keyboard.
        keymap.of([...defaultKeymap, ...historyKeymap, ...searchKeymap, indentWithTab]),
        EditorView.contentAttributes.of({ 'aria-label': 'Markdown', spellcheck: 'false' }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) onChange(this.text);
          if (update.docChanged || update.selectionSet) reportCursor(update.state);
        }),
      ],
    });
    reportCursor(this.view.state);
  }

  get text(): string {
    return this.view.state.doc.toString();
  }

  /** Replaces everything as one step, so a single undo brings the old text back. */
  replace(text: string): void {
    this.view.dispatch({
      changes: { from: 0, to: this.view.state.doc.length, insert: text },
      selection: { anchor: 0 },
      annotations: isolateHistory.of('full'),
      scrollIntoView: true,
    });
  }

  set wrap(isOn: boolean) {
    this.view.dispatch({ effects: this.#wrap.reconfigure(isOn ? EditorView.lineWrapping : []) });
  }
}
