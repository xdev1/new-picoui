import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { DataTableElement } from '../../main/index.js';
import type { RowQuery, TableColumns } from '../../main/react/index.js';
import { DataTable, useDataTableController } from '../../main/react/index.js';
import { button, rowKeys } from '../components/data-table/fixture.js';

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
function columnsOf(count: number, render: (text: string) => ReactNode): TableColumns<Wide> {
  return Array.from({ length: count }, (_, column) => {
    const key = `c${column + 1}`;

    return { key, render: (row: Wide) => render(row[key] ?? '') };
  });
}

type RowsProps = {
  columns: TableColumns<Wide>;
};

function Rows({ columns }: RowsProps) {
  const controller = useDataTableController<Wide>({ source: load, columns });

  return <DataTable controller={controller} pageSize={PAGE_SIZE} layout="table" />;
}

// The first row's key once it is another one than `before`, and React rendered its content (`rendered`).
async function otherFirstRow(table: Element, before: string | undefined, rendered: boolean): Promise<string> {
  for (let round = 0; round < 5000; round++) {
    const first = rowKeys(table)[0];

    if (
      first !== undefined && first !== before && (!rendered || table.querySelector(`[slot="cell-c1-${first}"]`))
    ) {
      return first;
    }

    await new Promise((resolve) => setTimeout(resolve));
  }

  throw new Error('The page did not change');
}

// The median time of a page change, the new page's rows laid out: the pages 1 and 2 in turn.
async function pagingTime(columns: TableColumns<Wide>, rendered: boolean): Promise<number> {
  const container = document.body.appendChild(document.createElement('div'));
  const root = createRoot(container);

  root.render(<Rows columns={columns} />);

  // React renders in a task of its own.
  while (container.firstElementChild === null) {
    await new Promise((resolve) => setTimeout(resolve));
  }

  const table = container.firstElementChild as DataTableElement;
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

  root.unmount();

  return times.sort((a, b) => a - b)[Math.floor(RUNS / 2)]!;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('the cost of React content in slots', () => {
  // What React renders is a child of the table, assigned to a slot of its cell; a text is the cell's own. Alone,
  // 3 columns take about 80 ms (texts: 55 ms), 20 columns about 490 ms (texts: 245 ms): React's own work, growing
  // with the cells. Four times that with 20 columns when the old page's content is still there while the table
  // changes its tree. A loose bound: the times vary while other tests run.
  // Tried again when it fails: another program's load slows one try, a real slowdown every one.
  it.each([3, MOST_COLUMNS])('pages 500 rows of %i rendered columns in the order of rows of texts', {
    timeout: 120_000,
    retry: 2,
  }, async (count) => {
    const text = await pagingTime(columnsOf(count, (value) => value), false);
    const nodes = await pagingTime(columnsOf(count, (value) => <strong>{value}</strong>), true);

    const measured = `paging ${PAGE_SIZE} rows of ${count} columns: texts ${text.toFixed(1)} ms, React in slots ${
      nodes.toFixed(1)
    } ms`;

    expect(nodes, measured).toBeLessThan(text * 3 + 50);
  });
});

describe('a filter control of React in the filters\' dialog', () => {
  function Filtered() {
    const controller = useDataTableController<Wide>({
      source: load,
      columns: [{ key: 'c1' }],
      filters: { c1: { label: 'First', filter: ({ labelledBy }) => <input aria-labelledby={labelledBy} /> } },
    });

    return <DataTable controller={controller} pageSize={5} layout="table" filterPlacement="dialog" />;
  }

  it('is shown there, still a child of the table', async () => {
    const container = document.body.appendChild(document.createElement('div'));
    const root = createRoot(container);

    root.render(<Filtered />);

    while (container.firstElementChild === null) {
      await new Promise((resolve) => setTimeout(resolve));
    }

    const table = container.firstElementChild as DataTableElement;

    await vi.waitFor(() => expect(rowKeys(table).length).toBeGreaterThan(0));
    table.shadowRoot!.querySelector<HTMLElement>('.data-table__filter-button')!.shadowRoot!.querySelector('button')!
      .click();

    const dialog = await vi.waitFor(() => {
      // The surface is in the dialog element (`<ui-dialog>`) in the scope's element.
      const found = table.shadowRoot!.querySelector('[id^="internal-dialog-"] > *')?.shadowRoot?.querySelector('.shell')
        ?.shadowRoot?.querySelector('dialog');

      expect(found?.open).toBe(true);

      return found!;
    });

    const input = await vi.waitFor(() => {
      const found = table.querySelector('input');

      expect(found?.getBoundingClientRect().width).toBeGreaterThan(0);

      return found!;
    });

    const box = input.getBoundingClientRect();
    const dialogBox = dialog.getBoundingClientRect();

    expect(box.left).toBeGreaterThan(dialogBox.left);
    expect(box.right).toBeLessThan(dialogBox.right);
    // Named by the filter's label, which React renders beside it.
    expect(document.getElementById(input.getAttribute('aria-labelledby') ?? '')?.textContent).toBe('First');

    root.unmount();
  });
});
