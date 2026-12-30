/** Everything GitMD remembers stays in this browser. */
const KEYS = {
  text: 'gitmd:last',
  name: 'gitmd:name',
  theme: 'gitmd:theme-choice',
  context: 'gitmd:context',
  view: 'gitmd:view',
  split: 'gitmd:split',
  wrap: 'gitmd:wrap',
  sync: 'gitmd:sync',
} as const;

export function recall(key: keyof typeof KEYS): string | null {
  try {
    return localStorage.getItem(KEYS[key]);
  } catch {
    // Storage can be switched off. The app works without it.
    return null;
  }
}

/** Reports whether the value was kept, because storage can be full or switched off. */
export function remember(key: keyof typeof KEYS, value: string | null): boolean {
  try {
    if (value === null) localStorage.removeItem(KEYS[key]);
    else localStorage.setItem(KEYS[key], value);
    return true;
  } catch {
    return false;
  }
}
