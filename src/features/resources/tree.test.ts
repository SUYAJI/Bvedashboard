import { describe, expect, it } from 'vitest';
import { growTree, limbOrder, TREE } from './tree.ts';

const COUNTS = [216, 41, 49, 33, 41, 102, 34];

describe('the tree', () => {
  it('has a leaf for every token, on the limb it belongs to', () => {
    const { leaves, names } = growTree(COUNTS);
    COUNTS.forEach((count, limb) => expect(leaves.filter((leaf) => leaf.limb === limb)).toHaveLength(count));
    expect(names).toHaveLength(COUNTS.length);
  });

  it('is the same tree every time, and keeps inside its drawing', () => {
    const tree = growTree(COUNTS);
    expect(growTree(COUNTS)).toEqual(tree);
    for (const { x, y } of [...tree.leaves, ...tree.boughs.map((bough) => bough.to)]) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(TREE.width);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(TREE.height);
    }
  });

  it('puts the heaviest limb in the middle', () => {
    const order = limbOrder(COUNTS);
    expect([...order].sort()).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(order[3]).toBe(0);
  });

  it('stands with limbs that have nothing on them yet', () => {
    expect(growTree([0, 0, 1]).leaves).toHaveLength(1);
  });
});
