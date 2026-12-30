/** A source line and the height at which the preview shows it. */
export interface Anchor {
  line: number;
  top: number;
}

/** Finds the matching value on the other side, in proportion between the two nearest anchors. */
export function translate(
  anchors: readonly Anchor[],
  value: number,
  from: keyof Anchor,
  to: keyof Anchor,
): number {
  const after = anchors.findIndex((anchor) => anchor[from] > value);
  if (after === 0) return anchors[0]![to];
  if (after === -1) return anchors.at(-1)?.[to] ?? 0;
  const start = anchors[after - 1]!;
  const end = anchors[after]!;
  const progress = (value - start[from]) / (end[from] - start[from]);
  return start[to] + progress * (end[to] - start[to]);
}
