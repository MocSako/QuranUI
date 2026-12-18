/**
 * The book is right-bound: pages turn from left to right. A leaf has two faces:
 * `a` is up while the leaf lies on the left of the spine, `b` once it has been
 * turned onto the right. Values are 1-based book page numbers, or null for
 * blank paper.
 *
 * `position` is the number of leaves lying on the right of the spine.
 */
export interface Leaf {
  a: number | null;
  b: number | null;
}

export function buildLeaves(pageCount: number): Leaf[] {
  // Leaf 0 already lies on the right and carries page 1, as in a printed mushaf.
  const leaves: Leaf[] = [];
  for (let j = 0; j <= Math.floor(pageCount / 2); j++) {
    const a = j === 0 || 2 * j > pageCount ? null : 2 * j;
    const b = 2 * j + 1 <= pageCount ? 2 * j + 1 : null;
    leaves.push({ a, b });
  }
  return leaves;
}

export function initialPosition(): number {
  return 1;
}

export function canTurnForward(leaves: Leaf[], position: number): boolean {
  return position + 1 <= leaves.length - 1;
}

export function canTurnBack(position: number): boolean {
  return position >= 2;
}

/** Visible pages in reading order: the right page first. */
export function visiblePages(leaves: Leaf[], position: number): number[] {
  return [leaves[position - 1]?.b, leaves[position]?.a].filter((p): p is number => p != null);
}

/** The book page facing up on one half. Left is 1, right is −1. */
export function faceOn(leaves: Leaf[], position: number, half: 1 | -1): number | null {
  switch (half) {
    case 1:
      return leaves[position]?.a ?? null;
    case -1:
      return leaves[position - 1]?.b ?? null;
    default: {
      const unreachable: never = half;
      return unreachable;
    }
  }
}

/** Whether Next or Previous can turn a leaf from this position. */
export function canStep(leaves: Leaf[], position: number, dir: 1 | -1): boolean {
  return dir === 1 ? canTurnForward(leaves, position) : canTurnBack(position);
}
