import type { TableController, TableControllerOptions } from '../../../main/index.js';
import { createDataTableController, DataTableElement } from '../../../main/index.js';

export type { Person };
export {
  allPeople,
  button,
  change,
  click,
  clickCell,
  find,
  inside,
  mountTable,
  pagination,
  peopleSource,
  placed,
  rowKeys,
  selectedKeys,
  settle,
  texts,
  typeInto,
};

type Person = { id: string; name: string; age: number; city: string };

const allPeople: readonly Person[] = Array.from({ length: 30 }, (_, index) => ({
  id: `p${index + 1}`,
  name: `Person ${String(index + 1).padStart(2, '0')}`,
  age: 20 + index,
  city: index % 2 === 0 ? 'Berlin' : 'Paris',
}));

if (customElements.get('test-data-table') === undefined) {
  customElements.define('test-data-table', class extends DataTableElement {});
}

// A source over a fixed list: sorted by the query's sort, cut to its page; it notes each query.
function peopleSource(people: readonly Person[] = allPeople) {
  const queries: unknown[] = [];

  const source: TableControllerOptions<Person>['source'] = async (query) => {
    queries.push(query);

    const text = query.search.toLowerCase();
    const rows = people.filter((person) => person.name.toLowerCase().includes(text));
    const { sort } = query;

    if (sort !== undefined) {
      const key = sort.key as keyof Person;

      rows.sort((a, b) =>
        (sort.direction === 'asc' ? 1 : -1) * String(a[key]).localeCompare(String(b[key]), 'en', { numeric: true })
      );
    }

    return { rows: rows.slice((query.page - 1) * query.pageSize, query.page * query.pageSize), total: rows.length };
  };

  return { source, queries };
}

// Lets the pending loads and renders finish.
async function settle(): Promise<void> {
  for (let round = 0; round < 5; round++) {
    await new Promise((resolve) => setTimeout(resolve));
  }
}

type Mounted<Row> = { table: DataTableElement; controller: TableController<Row> };

// A table in the document, with its first page loaded.
async function mountTable<Row>(
  options: TableControllerOptions<Row>,
  attributes: Readonly<Record<string, string>> = {},
): Promise<Mounted<Row>> {
  const table = document.createElement('test-data-table') as DataTableElement;
  const controller = createDataTableController(options);

  // The filters in the table itself, unless a test says otherwise: jsdom has no modal dialogs, which the default
  // place of the filters needs.
  table.setAttribute('filter-placement', 'table');

  for (const [name, value] of Object.entries(attributes)) {
    table.setAttribute(name, value);
  }

  table.controller = controller;
  document.body.append(table);
  await settle();

  return { table, controller };
}

// Where the table renders: its shadow root (a part of it given instead stays as it is).
function inside(scope: ParentNode): ParentNode {
  return scope instanceof Element && scope.shadowRoot !== null ? scope.shadowRoot : scope;
}

// Where the table's pagination renders (its own shadow root); `undefined`: the table shows none.
function pagination(table: ParentNode): ShadowRoot | undefined {
  return inside(table).querySelector('.data-table__pagination')?.shadowRoot ?? undefined;
}

function rowKeys(table: Element): string[] {
  return [...inside(table).querySelectorAll<HTMLElement>('[role="row"][data-row-key]')].map((row) =>
    row.dataset['rowKey'] ?? ''
  );
}

function texts(table: ParentNode, selector: string): string[] {
  return [...inside(table).querySelectorAll(selector)].map((element) => shownText(element).trim());
}

// An element's text as shown: a slot's is its assigned content's (the app's, in the table's light DOM), without the
// hidden label that comes along.
function shownText(node: Node): string {
  if (node instanceof HTMLSlotElement) {
    return node.assignedNodes().map(shownText).join('');
  }

  if (node instanceof HTMLElement && node.hidden) {
    return '';
  }

  return node instanceof Element ? [...node.childNodes].map(shownText).join('') : node.textContent ?? '';
}

// An element of the app's content at a place of the table (`area`, in the shadow tree): the content is in the
// table's light DOM, assigned to a slot there.
function placed<E extends HTMLElement = HTMLElement>(table: Element, area: string, selector: string): E {
  for (const slot of find(table, area).querySelectorAll('slot')) {
    for (const carrier of slot.assignedElements()) {
      const found = carrier.querySelector<E>(selector);

      if (found !== null) {
        return found;
      }
    }
  }

  throw new Error(`Nothing placed in ${area} matches ${selector}`);
}

// One of the table's buttons by its accessible name (its `aria-label`) or its text: the host of the inner button.
// Also one of its pagination's.
function button(scope: ParentNode, name: string): HTMLElement {
  const candidates = [
    ...inside(scope).querySelectorAll<HTMLElement>('[class*="data-table__"], button'),
    ...(pagination(scope)?.querySelectorAll<HTMLElement>('[class], button') ?? []),
  ];

  const found = candidates.find((element) =>
    (element.localName === 'button' || element.localName.includes('-button-'))
    && (element.getAttribute('aria-label') === name || element.textContent?.trim() === name)
  );

  if (found === undefined) {
    throw new Error(`No button "${name}"`);
  }

  return found;
}

// A click as the user makes it: on the inner button of a custom element, so the host's own handling runs too.
async function click(element: Element, init: MouseEventInit = {}): Promise<void> {
  const inner = element.shadowRoot?.querySelector<HTMLElement>('button, input') ?? element;

  inner.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, cancelable: true, ...init }));
  await settle();
}

// An element of the table, or of its pagination, that must be there.
function find<E extends HTMLElement = HTMLElement>(scope: ParentNode, selector: string): E {
  const found = inside(scope).querySelector<E>(selector) ?? pagination(scope)?.querySelector<E>(selector) ?? null;

  if (found === null) {
    throw new Error(`Nothing matches ${selector}`);
  }

  return found;
}

// A click on a row's cell (by default its first data cell), as the user makes it.
async function clickCell(table: Element, key: string, init: MouseEventInit = {}, type = 'click'): Promise<void> {
  const cell = find(table, `[role="row"][data-row-key="${key}"] .data-table__cell:not([data-meta])`);

  cell.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, detail: 1, ...init }));
  await settle();
}

function selectedKeys(table: Element): string[] {
  return [
    ...inside(table).querySelectorAll<HTMLElement>(
      '[role="row"][data-row-key][data-selected]:not(.data-table__detail-row)',
    ),
  ]
    .map((row) => row.dataset['rowKey'] ?? '');
}

// A change of a control by the user: the event its element reports.
async function change(control: Element): Promise<void> {
  control.dispatchEvent(new Event('change', { bubbles: true }));
  await settle();
}

// Text typed into a field: into its inner input, reported as the field does.
async function typeInto(field: Element, text: string): Promise<void> {
  const input = field.shadowRoot?.querySelector<HTMLInputElement>('input') ?? (field as HTMLInputElement);

  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  await settle();
}
