import { afterEach, describe, expect, it } from 'vitest';

import type { RowQuery, TableColumn, TableContent } from '../../../main/index.js';
import { button, mountTable, rowKeys } from './fixture.js';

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
function columnsOf(count: number, render: (text: string) => TableContent): readonly TableColumn<Wide>[] {
  return Array.from({ length: count }, (_, column) => {
    const key = `c${column + 1}`;

    return { key, render: (row: Wide) => render(row[key] ?? '') };
  });
}

function nodeOf(text: string): HTMLElement {
  const node = document.createElement('strong');

  node.textContent = text;

  return node;
}

// The first row's key once it is another one than `before`: the next page is rendered.
async function otherFirstRow(table: Element, before: string | undefined): Promise<string> {
  for (let round = 0; round < 5000; round++) {
    const first = rowKeys(table)[0];

    if (first !== undefined && first !== before) {
      return first;
    }

    await new Promise((resolve) => setTimeout(resolve));
  }

  throw new Error('The page did not change');
}

// The median time of a page change, the new page's rows laid out: the pages 1 and 2 in turn.
async function pagingTime(columns: readonly TableColumn<Wide>[]): Promise<number> {
  const { table } = await mountTable<Wide>(
    { source: load, columns },
    { 'page-size': String(PAGE_SIZE), layout: 'table' },
  );

  const times: number[] = [];
  let first = await otherFirstRow(table, undefined);

  for (let run = 0; run < RUNS; run++) {
    const to = run % 2 === 0 ? 'Next page' : 'Previous page';
    const start = performance.now();

    button(table, to).shadowRoot!.querySelector('button')!.click();
    first = await otherFirstRow(table, first);

    expect(table.getBoundingClientRect().height).toBeGreaterThan(0);
    times.push(performance.now() - start);
  }

  table.remove();

  return times.sort((a, b) => a - b)[Math.floor(RUNS / 2)]!;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('the cost of slots', () => {
  // A node of the app is a child of the table, assigned to a slot of its cell; a text is the cell's own. Both
  // take about the same time (3 columns: 60 ms, 20 columns: 310 ms); more when the old page's carriers are still
  // there while its slots go.
  // Tried again when it fails: another program's load slows one try, a real slowdown every one.
  it.each([3, MOST_COLUMNS])('pages 500 rows of %i rendered columns about as fast as rows of texts', {
    timeout: 120_000,
    retry: 2,
  }, async (count) => {
    const text = await pagingTime(columnsOf(count, (value) => value));
    const nodes = await pagingTime(columnsOf(count, nodeOf));

    const measured = `paging ${PAGE_SIZE} rows of ${count} columns: texts ${text.toFixed(1)} ms, nodes in slots ${
      nodes.toFixed(1)
    } ms`;

    expect(nodes, measured).toBeLessThan(text * 1.5 + 10);
  });
});
