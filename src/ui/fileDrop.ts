/** Accepts files dropped anywhere. Dragging text inside the editor keeps working. */
export function setUpFileDrop(hint: HTMLElement, onFile: (file: File) => void): void {
  const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false;

  // Capturing comes before the editor, which would insert the file at the cursor.
  const listen = (type: 'dragover' | 'dragleave' | 'drop', handle: (event: DragEvent) => void) =>
    window.addEventListener(
      type,
      (event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        event.stopPropagation();
        handle(event);
      },
      { capture: true },
    );

  listen('dragover', () => {
    hint.hidden = false;
  });
  listen('dragleave', (event) => {
    // Only leaving the window has no element to go to.
    if (event.relatedTarget === null) hint.hidden = true;
  });
  listen('drop', (event) => {
    hint.hidden = true;
    const file = event.dataTransfer?.files[0];
    if (file) onFile(file);
  });
}
