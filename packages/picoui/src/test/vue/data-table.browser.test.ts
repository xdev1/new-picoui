import { describe, expect, it } from 'vitest';
import { defineComponent, h } from 'vue';

import type { DataTableElement } from '../../main/index.js';
import type { RowQuery, TableColumns, VueContent } from '../../main/vue/index.js';
import { DataTable, useDataTableController } from '../../main/vue/index.js';
import { button, rowKeys } from '../components/data-table/fixture.js';
import { mount, unmount } from './helpers.js';

const PAGE_SIZE = 500;
const RUNS = 7;
const MOST_COLUMNS = 20;

// A row of `MOST_COLUMNS` fields (`c1`, `c2`, …).
type Wide = { id: string } & Record<string, string>;

const many: readonly Wide[] = Array.from({ length: PAGE_SIZE * 2 }, (_, row) => ({
  id: `r${row + 1}`,
  ...Object.fromEntries(
    Array.from({ length: MOST_COLUMNS }, (_, column) => [`c${column + 1}`, `${row + 1}.${column + 1}`]),
  ),
}));

const load = async (query: RowQuery) => ({
  rows: many.slice((query.page - 1) * query.pageSize, query.page * query.pageSize),
  total: many.length,
});

// The first `count` columns, each rendered by `render`.
function columnsOf(count: number, render: (text: string) => VueContent): TableColumns<Wide> {
  return Array.from({ length: count }, (_, column) => {
    const key = `c${column + 1}`;

    return { key, render: (row: Wide) => render(row[key] ?? '') };
  });
}

// The first row's key once it is another one than `before`, and Vue rendered its content (`rendered`).
async function otherFirstRow(table: Element, before: string | undefined, rendered: boolean): Promise<string> {
  for (let round = 0; round < 5000; round++) {
    const first = rowKeys(table)[0];

    if (first !== undefined && first !== before && (!rendered || table.querySelector(`[slot="cell-c1-${first}"]`))) {
      return first;
    }

    await new Promise((resolve) => setTimeout(resolve));
  }

  throw new Error('The page did not change');
}

// The median time of a page change, the new page's rows laid out: the pages 1 and 2 in turn.
async function pagingTime(columns: TableColumns<Wide>, rendered: boolean): Promise<number> {
  const Rows = defineComponent(() => {
    const controller = useDataTableController<Wide>({ source: load, columns });

    return () => h(DataTable<Wide>, { controller, pageSize: PAGE_SIZE, layout: 'table' });
  });

  const table = mount<DataTableElement>(() => h(Rows));
  const times: number[] = [];
  let first = await otherFirstRow(table, undefined, rendered);

  for (let run = 0; run < RUNS; run++) {
    const to = run % 2 === 0 ? 'Next page' : 'Previous page';
    const start = performance.now();

    button(table, to).shadowRoot!.querySelector('button')!.click();
    first = await otherFirstRow(table, first, rendered);

    expect(table.getBoundingClientRect().height).toBeGreaterThan(0);
    times.push(performance.now() - start);
  }

  unmount();

  return times.sort((a, b) => a - b)[Math.floor(RUNS / 2)]!;
}

describe('the cost of Vue content in slots', () => {
  // As for React (`src/test/react/data-table.browser.test.tsx`): a loose bound, since the times vary while other
  // tests run. Several times that when the old page's content is still there while the table changes its tree.
  // Tried again when it fails: another program's load slows one try, a real slowdown every one.
  it.each([3, MOST_COLUMNS])('pages 500 rows of %i rendered columns in the order of rows of texts', {
    timeout: 120_000,
    retry: 2,
  }, async (count) => {
    const text = await pagingTime(columnsOf(count, (value) => value), false);
    const nodes = await pagingTime(columnsOf(count, (value) => h('strong', value)), true);

    const measured = `paging ${PAGE_SIZE} rows of ${count} columns: texts ${text.toFixed(1)} ms, Vue in slots ${
      nodes.toFixed(1)
    } ms`;

    expect(nodes, measured).toBeLessThan(text * 3 + 50);
  });
});
