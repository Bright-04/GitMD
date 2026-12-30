import type { MarkdownIt } from 'markdown-it';

const MARKER = /^\[([ xX])\](?=\s)/;

/** Turns list items that start with `[ ]` or `[x]` into checkboxes. */
export function taskLists(md: MarkdownIt): void {
  md.core.ruler.after('inline', 'github_task_lists', ({ tokens, Token }) => {
    const lists: (typeof tokens)[number][] = [];

    tokens.forEach((token, index) => {
      if (/^(bullet|ordered)_list_open$/.test(token.type)) lists.push(token);
      if (/^(bullet|ordered)_list_close$/.test(token.type)) lists.pop();
      if (token.type !== 'list_item_open') return;

      const inline = tokens[index + 2];
      const text = inline?.type === 'inline' ? inline.children?.[0] : undefined;
      const mark = text?.type === 'text' ? MARKER.exec(text.content)?.[1] : undefined;
      if (!inline?.children || !text || mark === undefined) return;

      text.content = text.content.replace(MARKER, '');
      const done = mark !== ' ';
      const checkbox = new Token('html_inline', '', 0);
      checkbox.content = `<input type="checkbox" class="task-list-item-checkbox" disabled${done ? ' checked' : ''} aria-label="${done ? 'Completed' : 'Incomplete'} task">`;
      inline.children.unshift(checkbox);

      token.attrSet('class', 'task-list-item');
      lists.at(-1)?.attrSet('class', 'contains-task-list');
    });
  });
}
