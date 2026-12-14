import { describe, expect, it } from 'vitest';

import { FormDialogData } from '../../../main/index.js';

const data = (entries: [string, string | File][]) => {
  const result = new FormDialogData();
  for (const [key, value] of entries) {
    result.append(key, value);
  }
  return result;
};

describe('FormDialogData', () => {
  it('string(): the first value, the fallback when absent or a file', () => {
    const d = data([['a', 'x'], ['a', 'y'], ['f', new File(['1'], 'f.txt')]]);

    expect(d.string('a')).toBe('x');
    expect(d.string('missing')).toBeNull();
    expect(d.string('missing', '-')).toBe('-');
    expect(d.string('f')).toBeNull();
    expect(d.strings('a')).toEqual(['x', 'y']);
  });

  it('number(): blank and non-numeric values are absent', () => {
    const d = data([['n', '42'], ['blank', ' '], ['text', 'abc'], ['list', '1'], ['list', ''], ['list', 'x'], [
      'list',
      '3',
    ]]);

    expect(d.number('n')).toBe(42);
    expect(d.number('blank')).toBeNull();
    expect(d.number('text', 0)).toBe(0);
    expect(d.numbers('list')).toEqual([1, 3]);
  });

  it('boolean(): checkbox semantics', () => {
    const d = data([['on', 'on'], ['zero', '0'], ['no', 'NO'], ['empty', '']]);

    expect(d.boolean('on')).toBe(true);
    expect(d.boolean('zero')).toBe(false);
    expect(d.boolean('no')).toBe(false);
    expect(d.boolean('empty')).toBe(false);
    expect(d.boolean('missing')).toBe(false);
  });

  it('integer(): only whole numbers', () => {
    const d = data([['i', '7'], ['f', '7.5']]);

    expect(d.integer('i')).toBe(7);
    expect(d.integer('f')).toBeNull();
    expect(d.integer('f', 0)).toBe(0);
  });

  it('date(): the values of date inputs, null when unparseable', () => {
    const d = data([['d', '2026-12-06'], ['bad', 'tomorrow']]);
    const fallback = new Date(0);

    expect(d.date('d')?.toISOString()).toBe('2026-12-06T00:00:00.000Z');
    expect(d.date('bad')).toBeNull();
    expect(d.date('missing', fallback)).toBe(fallback);
  });

  it('file() and files(): only the files', () => {
    const one = new File(['1'], 'one.txt');
    const two = new File(['2'], 'two.txt');
    const d = data([['f', one], ['f', 'text'], ['f', two]]);

    expect(d.file('f')).toBe(one);
    expect(d.files('f')).toEqual([one, two]);
    expect(d.boolean('f')).toBe(true);
  });

  it('fieldNames() and toRecord()', () => {
    const d = data([['a', '1'], ['b', '2'], ['a', '3']]);

    expect(d.fieldNames()).toEqual(['a', 'b']);
    expect(d.toRecord()).toEqual({ a: ['1', '3'], b: '2' });
  });
});
