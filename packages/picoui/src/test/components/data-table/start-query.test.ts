import { describe, expect, it } from 'vitest';

import type { Person } from './fixture.js';
import { find, mountTable, peopleSource, rowKeys } from './fixture.js';

const columns = [{ key: 'name' }] as const;

describe('the start of a table', () => {
  it('loads the given page with the given search, which the search field shows', async () => {
    const { source, queries } = peopleSource();
    const { table } = await mountTable<Person>(
      { source, columns, defaultPage: 2, defaultSearch: 'Person 1' },
      { searchable: '', 'page-size': '4' },
    );

    expect(queries).toEqual([expect.objectContaining({ page: 2, search: 'Person 1' })]);
    expect(rowKeys(table)).toEqual(['p14', 'p15', 'p16', 'p17']);
    expect((find(table, 'internal-data-table-text-field-1') as HTMLInputElement).value).toBe('Person 1');
  });

  it('shows the last page when the given one is past it', async () => {
    const { source } = peopleSource();
    const { table } = await mountTable<Person>({ source, columns, defaultPage: 9 }, { 'page-size': '25' });

    expect(rowKeys(table)).toEqual(['p26', 'p27', 'p28', 'p29', 'p30']);
  });
});
