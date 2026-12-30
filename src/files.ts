const MAX_BYTES = 2 * 1024 * 1024;

export class FileError extends Error {}

export async function readTextFile(file: File): Promise<string> {
  if (file.size > MAX_BYTES) throw new FileError(`${file.name} is larger than 2 MB.`);
  try {
    // Strict decoding refuses images and other files that are not text.
    return new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
  } catch {
    throw new FileError(`${file.name} is not a text file.`);
  }
}

export function download(name: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: `${type};charset=utf-8` }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // Some browsers read the address only after the click.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
