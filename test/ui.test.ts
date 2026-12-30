import { describe, expect, it } from 'vitest';
import { FileError, readTextFile } from '../src/files.ts';
import { LiveContent } from '../src/preview/liveContent.ts';
import { translate } from '../src/ui/scrollMap.ts';

describe('translate', () => {
  const anchors = [
    { line: 0, top: 0 },
    { line: 10, top: 100 },
    { line: 20, top: 500 },
  ];

  it('goes both ways', () => {
    expect(translate(anchors, 15, 'line', 'top')).toBe(300);
    expect(translate(anchors, 300, 'top', 'line')).toBe(15);
  });

  it('stays inside the document', () => {
    expect(translate(anchors, 99, 'line', 'top')).toBe(500);
    expect(translate(anchors, -5, 'line', 'top')).toBe(0);
  });
});

describe('LiveContent', () => {
  function setUp(...versions: string[]) {
    const root = document.createElement('div');
    const content = new LiveContent(root);
    const show = (html: string) => {
      const template = document.createElement('template');
      template.innerHTML = html;
      content.update(template.content);
    };
    for (const html of versions) show(html);
    return { root, show };
  }

  it('keeps blocks before and after a change', () => {
    const { root, show } = setUp('<p>a</p><p>b</p><p>c</p>');
    const [first, , last] = root.children;
    show('<p>a</p><p>new</p><p>more</p><p>c</p>');
    expect(root.textContent).toBe('anewmorec');
    expect(root.children[0]).toBe(first);
    expect(root.children[3]).toBe(last);
  });

  it('updates the lines of blocks that only moved', () => {
    const { root, show } = setUp('<p data-line="0">a</p><p data-line="2">b</p>');
    const moved = root.children[1];
    show('<p data-line="0">a</p><p data-line="2">new</p><p data-line="4">b</p>');
    expect(root.children[2]).toBe(moved);
    expect(moved?.getAttribute('data-line')).toBe('4');
  });

  it.each([
    ['<p>a</p><p>a</p>', '<p>a</p>'],
    ['<p>a</p>', '<p>a</p><p>a</p><p>a</p>'],
    ['<p>a</p><p>b</p>', ''],
    ['', '<p>a</p>'],
    ['<p>a</p><p>b</p><p>a</p>', '<p>b</p><p>a</p><p>b</p>'],
  ])('goes from %j to %j', (before, after) => {
    expect(setUp(before, after).root.innerHTML).toBe(after);
  });
});

describe('readTextFile', () => {
  it('reads text', async () => {
    expect(await readTextFile(new File(['# Hé'], 'a.md'))).toBe('# Hé');
  });

  it('refuses files that are not text or too large', async () => {
    const image = new File([new Uint8Array([0x89, 0x50, 0xff, 0xfe])], 'a.png');
    await expect(readTextFile(image)).rejects.toThrow(FileError);
    const huge = new File(['x'.repeat(2 * 1024 * 1024 + 1)], 'b.md');
    await expect(readTextFile(huge)).rejects.toThrow('larger than 2 MB');
  });
});
