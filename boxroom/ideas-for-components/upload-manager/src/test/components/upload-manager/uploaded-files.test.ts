import { describe, expect, it } from 'vitest';

import { pageOfFiles, rowsOf, sizeClassOf, typeOf } from '../../../main/components/upload-manager/uploaded-files.js';
import type { RowQuery, UploadedFile } from '../../../main/index.js';

const file = (name: string, size: number, author: string, day: number): UploadedFile => ({
  name,
  size,
  author,
  date: new Date(2026, 0, day, 12),
  url: `https://example.com/${name}`,
});

const ROWS = rowsOf([
  file('b.pdf', 50_000, 'Anna', 3),
  file('a.png', 2_000_000, 'Jonas', 1),
  file('c.pdf', 500_000, 'Anna', 2),
]);

const query = (change: Partial<RowQuery> = {}): RowQuery => ({
  page: 1,
  pageSize: 25,
  search: '',
  filters: {},
  ...change,
});

const names = (change: Partial<RowQuery>) => pageOfFiles(ROWS, query(change)).rows.map((row) => row.name);

describe('the files as rows', () => {
  it('their type and size class', () => {
    expect(typeOf('report.final.pdf')).toBe('PDF');
    expect(typeOf('README')).toBe('');
    expect([50_000, 500_000, 2_000_000].map(sizeClassOf)).toEqual(['small', 'medium', 'large']);
  });

  it('sorts by name, size and date', () => {
    expect(names({ sort: { key: 'name', direction: 'asc' } })).toEqual(['a.png', 'b.pdf', 'c.pdf']);
    expect(names({ sort: { key: 'size', direction: 'desc' } })).toEqual(['a.png', 'c.pdf', 'b.pdf']);
    expect(names({ sort: { key: 'date', direction: 'asc' } })).toEqual(['a.png', 'c.pdf', 'b.pdf']);
  });

  it('searches the name, the type and the author', () => {
    expect(names({ search: 'png' })).toEqual(['a.png']);
    expect(names({ search: 'anna' })).toEqual(['b.pdf', 'c.pdf']);
  });

  it('filters by name, type, author, size class and date', () => {
    expect(names({ filters: { name: { text: 'c', match: 'startsWith' } } })).toEqual(['c.pdf']);
    expect(names({ filters: { type: ['PNG'] } })).toEqual(['a.png']);
    expect(names({ filters: { author: { text: 'jon', match: 'contains' } } })).toEqual(['a.png']);
    expect(names({ filters: { size: ['small', 'large'] } })).toEqual(['b.pdf', 'a.png']);
    expect(names({ filters: { date: { from: '2026-01-02', to: '2026-01-03' } } })).toEqual(['b.pdf', 'c.pdf']);
  });

  it('pages', () => {
    const page = pageOfFiles(ROWS, query({ page: 2, pageSize: 2, sort: { key: 'name', direction: 'asc' } }));

    expect(page).toMatchObject({ total: 3 });
    expect(page.rows.map((row) => row.name)).toEqual(['c.pdf']);
  });
});
