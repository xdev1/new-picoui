import type { FilterValue, RowQuery, SortDirection } from 'picoui';

export type { ListStart, Search };
export { sameSearch, searchOfQuery, startOfSearch };

/** The part of a list's address after the `?`. */
type Search = Readonly<Record<string, unknown>>;

type ListStart = {
  defaultPage: number;
  defaultSearch: string;
  defaultSort?: { key: string; direction: SortDirection };
  defaultFilters: Record<string, FilterValue>;
};

/** A table's query as the address has it; what is as at the start is left out. */
function searchOfQuery(query: RowQuery, fixed: Readonly<Record<string, FilterValue>> = {}): Search {
  return {
    ...(query.page > 1 ? { page: query.page } : {}),
    ...(query.sort === undefined ? {} : { sort: query.sort.key, dir: query.sort.direction }),
    ...(query.search === '' ? {} : { search: query.search }),
    ...Object.fromEntries(Object.entries(query.filters).filter(([key]) => !(key in fixed))),
  };
}

/** Where a table starts, from an address; `columns`: the ones with a filter and a sort. */
function startOfSearch(search: Search, columns: readonly string[]): ListStart {
  const { page, sort, dir, search: text } = search;

  return {
    defaultPage: typeof page === 'number' && page >= 1 ? Math.trunc(page) : 1,
    defaultSearch: text === undefined ? '' : String(text),
    ...(typeof sort === 'string' && columns.includes(sort)
      ? { defaultSort: { key: sort, direction: dir === 'desc' ? 'desc' : 'asc' } }
      : {}),
    defaultFilters: Object.fromEntries(
      Object.entries(search).filter(([key]) => columns.includes(key)),
    ) as Record<string, FilterValue>,
  };
}

// The same address, whatever the order of its parts.
function sameSearch(a: Search, b: Search): boolean {
  const text = (search: Search) => JSON.stringify(Object.keys(search).sort().map((key) => [key, search[key]]));

  return text(a) === text(b);
}
