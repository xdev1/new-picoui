import { describe, expect, it } from 'vitest';

import { matchByPrefix, orderByGroup, stepActive } from '../../../../main/components/shared/combo/options.js';

const ALL = () => true;

describe('orderByGroup', () => {
  it('groups the items by their heading, in the order the headings first appear', () => {
    const items = ['a1', 'b1', 'a2', 'c1', 'b2'];

    expect(orderByGroup(items, (item) => item[0])).toEqual(['a1', 'a2', 'b1', 'b2', 'c1']);
  });

  it('keeps the order without groups', () => {
    expect(orderByGroup(['b', 'a'], undefined)).toEqual(['b', 'a']);
  });
});

describe('stepActive', () => {
  const enabled = (index: number) => index !== 2;

  it('starts at the first or the last enabled option', () => {
    expect(stepActive(5, ALL, -1, 1)).toBe(0);
    expect(stepActive(5, ALL, -1, -1)).toBe(4);
  });

  it('skips disabled options', () => {
    expect(stepActive(5, enabled, 1, 1)).toBe(3);
    expect(stepActive(5, enabled, 3, -1)).toBe(1);
  });

  it('does not wrap around', () => {
    expect(stepActive(5, ALL, 4, 1)).toBe(4);
    expect(stepActive(5, ALL, 0, -1)).toBe(0);
  });

  it('moves by a page, at most to the end', () => {
    expect(stepActive(25, ALL, 3, 10)).toBe(13);
    expect(stepActive(25, ALL, 20, 10)).toBe(24);
  });

  it('stays when everything beyond is disabled', () => {
    expect(stepActive(3, (index) => index === 0, 0, 1)).toBe(0);
  });

  it('finds nothing without an enabled option', () => {
    expect(stepActive(3, () => false, -1, 1)).toBe(-1);
  });
});

describe('matchByPrefix', () => {
  const labels = ['Apple', 'Banana', 'Blueberry', 'Cherry'];

  it('finds the first option starting with the text, any case', () => {
    expect(matchByPrefix(labels, ALL, -1, 'b')).toBe(1);
    expect(matchByPrefix(labels, ALL, -1, 'BLU')).toBe(2);
  });

  it('the same letter again goes to the next match, round', () => {
    expect(matchByPrefix(labels, ALL, 1, 'b')).toBe(2);
    expect(matchByPrefix(labels, ALL, 2, 'b')).toBe(1);
  });

  it('skips disabled options', () => {
    expect(matchByPrefix(labels, (index) => index !== 1, -1, 'b')).toBe(2);
  });

  it('finds nothing', () => {
    expect(matchByPrefix(labels, ALL, -1, 'x')).toBe(-1);
  });
});
