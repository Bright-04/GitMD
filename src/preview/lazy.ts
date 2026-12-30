/** Loads something large on first use. Until it is there, callers get nothing and a later call back. */
export function lazy<T>(load: () => Promise<T>): (onReady: () => void) => T | undefined {
  let value: T | undefined;
  let isLoading = false;
  const waiting = new Set<() => void>();

  return (onReady) => {
    if (value !== undefined) return value;
    waiting.add(onReady);
    if (!isLoading) {
      isLoading = true;
      load().then(
        (loaded) => {
          value = loaded;
          for (const call of waiting) call();
          waiting.clear();
        },
        (error: unknown) => {
          // Without a connection the source stays visible. The next change tries again.
          console.warn('A part of the preview could not be loaded.', error);
          isLoading = false;
          waiting.clear();
        },
      );
    }
    return undefined;
  };
}
