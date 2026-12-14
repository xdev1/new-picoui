import { describe, expect, it } from 'vitest';

import { edgeEnabled, matchByPrefix, stepEnabled } from '../../../../main/components/shared/menu/items.js';

const all = () => true;

describe('stepEnabled', () => {
  it('wraps around the ends', () => {
    expect(stepEnabled(3, all, 2, 1)).toBe(0);
    expect(stepEnabled(3, all, 0, -1)).toBe(2);
  });

  it('from none: ↓ the first, ↑ the last', () => {
    expect(stepEnabled(3, all, -1, 1)).toBe(0);
    expect(stepEnabled(3, all, -1, -1)).toBe(2);
  });

  it('skips disabled items; none enabled: -1', () => {
    expect(stepEnabled(4, (index) => index !== 1, 0, 1)).toBe(2);
    expect(stepEnabled(3, () => false, 0, 1)).toBe(-1);
    expect(stepEnabled(0, all, -1, 1)).toBe(-1);
  });
});

describe('edgeEnabled', () => {
  it('the first or last enabled item', () => {
    expect(edgeEnabled(4, (index) => index !== 0, 1)).toBe(1);
    expect(edgeEnabled(4, (index) => index !== 3, -1)).toBe(2);
  });
});

describe('matchByPrefix', () => {
  const labels = ['Paste', 'Print', 'Open', 'Pin'];

  it('one letter from the next item on, around the end', () => {
    expect(matchByPrefix(labels, all, -1, 'p')).toBe(0);
    expect(matchByPrefix(labels, all, 0, 'p')).toBe(1);
    expect(matchByPrefix(labels, all, 3, 'p')).toBe(0);
  });

  it('more letters from the highlighted one on, any case', () => {
    expect(matchByPrefix(labels, all, 1, 'PR')).toBe(1);
    expect(matchByPrefix(labels, all, 0, 'pi')).toBe(3);
  });

  it('skips disabled items; no match: -1', () => {
    expect(matchByPrefix(labels, (index) => index !== 1, 0, 'pr')).toBe(-1);
    expect(matchByPrefix(labels, all, 0, 'x')).toBe(-1);
  });
});
