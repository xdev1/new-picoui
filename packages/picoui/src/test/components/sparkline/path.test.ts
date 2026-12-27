import { describe, expect, it } from 'vitest';

import { linePathOf, numbersOf } from '../../../main/components/sparkline/path.js';

describe('numbersOf', () => {
  it('reads numbers separated by spaces or commas, and leaves out what is none', () => {
    expect(numbersOf(' 3 5,4, -1.5  x 1e2 ')).toEqual([3, 5, 4, -1.5, 100]);
    expect(numbersOf('')).toEqual([]);
  });
});

describe('linePathOf', () => {
  it('has no path without values', () => {
    expect(linePathOf([], 'linear')).toBeUndefined();
  });

  it('puts the values at equal distances, the lowest at the bottom', () => {
    expect(linePathOf([0, 10, 5], 'linear')).toEqual({
      line: 'M0 100L50 0L100 50',
      area: 'M0 100L50 0L100 50V100H0Z',
    });
  });

  it('draws equal values and a single one as a level line in the middle', () => {
    expect(linePathOf([4, 4, 4], 'linear')!.line).toBe('M0 50L50 50L100 50');
    expect(linePathOf([7], 'linear')!.line).toBe('M0 50L100 50');
  });

  it('stays level until the next value in steps', () => {
    expect(linePathOf([0, 10, 5], 'step')!.line).toBe('M0 100H50V0H100V50');
  });

  it('draws a smooth curve that is level at a peak, so never above it', () => {
    expect(linePathOf([0, 10, 0], 'smooth')!.line).toBe('M0 100C16.67 66.67 33.33 0 50 0C66.67 0 83.33 66.67 100 100');
  });
});
