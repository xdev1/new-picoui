import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ButtonElement, DataTableElement, TextFieldElement } from '../../../main/index.js';
import { textFilter } from '../../../main/index.js';
import { click, find, inside, mountTable, peopleSource, rowKeys, settle, typeInto } from './fixture.js';

const columns = [{ key: 'name' as const }, { key: 'city' as const }];
const filters = { name: textFilter(), city: textFilter() };

// A table with two text filters, and the queries its source got.
async function mountWithFilters(attributes: Readonly<Record<string, string>> = {}) {
  const { source, queries } = peopleSource();
  const { table } = await mountTable({ source, columns: columns, filters: filters }, {
    layout: 'table',
    ...attributes,
  });

  return { table, queries };
}

const openFilters = (table: Element) => click(find(table, '.data-table__filter-button'));

afterEach(() => {
  document.body.replaceChildren();
});

// The filters' dialog is mounted in its table's shadow root: the one table of a test.
const theTable = () => document.querySelector<DataTableElement>('test-data-table');

type DialogHost = HTMLElement & { shadowRoot: ShadowRoot };

// The dialog element of the table's dialogs, while there is one.
const dialogHost = () => theTable()?.shadowRoot?.querySelector<DialogHost>('[id^="internal-dialog-"] > *') ?? null;

// The dialog's surface: in the dialog element (`<ui-dialog>`) in the scope's element.
const nativeDialog = () =>
  dialogHost()?.shadowRoot.querySelector('.shell')?.shadowRoot?.querySelector('dialog') ?? null;

const buttons = () => [...(dialogHost()?.shadowRoot.querySelectorAll<ButtonElement>('.action-button') ?? [])];

const buttonLabels = () => buttons().map((button) => button.textContent?.trim() ?? '');

// Waits until the dialog is open and its buttons are rendered.
async function openDialog(): Promise<HTMLDialogElement> {
  await vi.waitFor(() => {
    expect(nativeDialog()?.open).toBe(true);
    expect(buttons().length).toBeGreaterThan(0);
  });

  return nativeDialog()!;
}

async function clickButton(label: string): Promise<void> {
  const button = await vi.waitFor(() => {
    const found = buttons().find((each) => each.textContent?.trim() === label);

    expect(found).toBeDefined();

    return found!;
  });

  button.click();
}

// Waits until the dialog is gone (closed, and its exit animation ran).
const closed = () => vi.waitFor(() => expect(dialogHost()).toBeNull(), { timeout: 3000 });

const press = (key: string) =>
  nativeDialog()!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, composed: true, cancelable: true }));

// The content of the filters' dialog: the table's own element in it, with the filters in its shadow root.
const filtersOf = () => dialogHost()!.querySelector<HTMLElement>('form > div')!.shadowRoot!;

// Whether the table is gray, once its transition is over.
const filterOf = (table: Element) => getComputedStyle(find(table, '.data-table__table-area')).filter;
const gray = (table: Element) => vi.waitFor(() => expect(filterOf(table)).toContain('grayscale(1)'));
const colored = (table: Element) => vi.waitFor(() => expect(filterOf(table)).toBe('none'));

// The buttons the table put into the dialog's header (none: the header has no actions), by their names.
const headerButtons = () => [
  ...(dialogHost()!.querySelector('[slot="headerActions"] > div')?.shadowRoot!.querySelectorAll<HTMLElement>(
    '.data-table__icon-button',
  ) ?? []),
];
const headerActions = () => headerButtons().map((button) => button.getAttribute('aria-label'));
const headerAction = (name: string) => headerButtons().find((button) => button.getAttribute('aria-label') === name)!;

const nameField = () => filtersOf().querySelector<TextFieldElement>('[data-filter-key="name"] [data-filter-control]')!;

describe('the filters as a dialog', () => {
  it('are a drawer over the table with `filter-placement="table"`, and gray the table while open', async () => {
    const { table } = await mountWithFilters({ 'filter-placement': 'table' });

    await openFilters(table);
    expect(find(table, '[data-filter-drawer]').localName).toBe('section');
    expect(dialogHost()).toBeNull();
    await gray(table);
  });

  it.each(
    [['dialog', 'dialog'], ['drawer', 'drawer']] as const,
  )('are a form dialog of the dialogs with `filter-placement="%s"`', async (place, surface) => {
    const { table, queries } = await mountWithFilters({ 'filter-placement': place });

    await openFilters(table);

    const dialog = await openDialog();

    expect(dialog.matches(':modal')).toBe(true);
    expect(dialogHost()!.dataset['surface']).toBe(surface);
    expect(buttonLabels().sort()).toEqual(['Apply', 'Cancel']);
    // Clear and Reset are in the dialog's header, only when they do something.
    expect(headerActions()).toEqual([]);
    // Not the table's own drawer, and the table is gray.
    expect(inside(table).querySelector('.data-table__drawer')).toBeNull();
    await gray(table);
    expect([...filtersOf().querySelectorAll('.data-table__filter-label')].map((label) => label.textContent))
      .toEqual(['Name', 'City']);

    // Clear empties the draft and keeps the dialog.
    await typeInto(nameField(), 'Person 0');
    await vi.waitFor(() => expect(headerActions()).toEqual(['Clear', 'Reset']));
    await click(headerAction('Clear'));
    await vi.waitFor(() => expect(nameField().value).toBe(''));
    expect(headerActions()).toEqual([]);
    expect(dialog.open).toBe(true);

    // Apply applies it and closes.
    await typeInto(nameField(), 'Person 0');
    await clickButton('Apply');
    await closed();
    await settle();
    expect(queries.at(-1)).toMatchObject({ filters: { name: { text: 'Person 0' } } });
    await colored(table);
  });

  it('have the match modes of a text filter in a select field of the package, as high as the field', async () => {
    const { source, queries } = peopleSource();
    const { table } = await mountTable(
      { source, columns: columns, filters: { name: textFilter({ matchModes: true }) } },
      { layout: 'table', 'filter-placement': 'dialog' },
    );

    await openFilters(table);
    await openDialog();

    const field = nameField();
    const select = field.querySelector('.data-table__match-select')!;
    const frame = field.shadowRoot!.querySelector('.frame')!;

    await vi.waitFor(() => expect(field.shadowRoot!.activeElement?.tagName).toBe('INPUT'));
    // Inside the frame's borders, from edge to edge.
    await vi.waitFor(() => {
      const frameHeight = Math.round(frame.getBoundingClientRect().height);

      expect(frameHeight).toBeGreaterThan(20);
      expect(Math.round(select.getBoundingClientRect().height)).toBe(frameHeight - 2);
    });

    // The mode is chosen in the package's select field, and applied with the text.
    select.shadowRoot!.querySelector<HTMLElement>('input')!.click();

    const option = await vi.waitFor(() => {
      const found = [...select.shadowRoot!.querySelectorAll<HTMLElement>('[role="option"]')]
        .find((each) => each.textContent?.includes('starts with'));

      expect(found).toBeDefined();

      return found!;
    });

    option.click();
    await typeInto(field, 'Per');
    await clickButton('Apply');
    await closed();
    await settle();
    expect(queries.at(-1)).toMatchObject({ filters: { name: { text: 'Per', match: 'startsWith' } } });
  });

  it('drop a changed draft without a question', async () => {
    const { table, queries } = await mountWithFilters({ 'filter-placement': 'dialog' });
    const loads = queries.length;

    await openFilters(table);
    await openDialog();
    press('Escape');
    await closed();

    await openFilters(table);
    await openDialog();
    await typeInto(nameField(), 'Person 0');
    await clickButton('Cancel');
    await closed();
    await settle();
    expect(queries).toHaveLength(loads);
    expect(rowKeys(table).length).toBeGreaterThan(0);
  });

  it.each(['table', 'dialog'])(
    'give the name of a saved filter the focus with `filter-placement="%s"`',
    async (place) => {
      const { table } = await mountWithFilters({ 'filter-placement': place });

      table.savedFilters = { items: [], save: () => {}, remove: () => {} };
      await openFilters(table);

      if (place === 'dialog') {
        await openDialog();
      }

      const root = () => (place === 'dialog' ? filtersOf() : table.shadowRoot!);

      await typeInto(root().querySelector<TextFieldElement>('[data-filter-key="name"] [data-filter-control]')!, 'Ada');
      await click(root().querySelector<HTMLElement>('.data-table__save-filter')!);
      expect(root().activeElement?.className).toContain('data-table__save-name');
    },
  );

  it('go with their table, and refuse another place', async () => {
    const { table } = await mountWithFilters({ 'filter-placement': 'drawer' });

    await openFilters(table);
    await openDialog();
    table.remove();
    await closed();

    expect(() => {
      table.filterPlacement = 'page' as never;
    }).toThrow(RangeError);
    table.setAttribute('filter-placement', 'page');
    expect(table.filterPlacement).toBe('auto');
  });

  it('are the dialogs\' drawer by default, and the table\'s own drawer for a table in a modal dialog', async () => {
    const { table } = await mountWithFilters({ 'filter-placement': 'auto' });

    expect(table.filterPlacement).toBe('auto');
    await openFilters(table);
    await openDialog();
    expect(dialogHost()!.dataset['surface']).toBe('drawer');
    await clickButton('Cancel');
    await closed();

    // The same table in a modal dialog, here inside another element's shadow root.
    const host = document.createElement('div');
    const dialog = document.createElement('dialog');

    host.attachShadow({ mode: 'open' }).append(dialog);
    dialog.append(document.createElement('slot'));
    document.body.append(host);
    host.append(table);
    dialog.showModal();
    await settle();

    await openFilters(table);
    await vi.waitFor(() => expect(find(table, '[data-filter-drawer]').localName).toBe('section'));
    expect(dialogHost()).toBeNull();
    dialog.close();
  });

  it('show an app\'s own filter control, in its slot of the table', async () => {
    const control = document.createElement('input');
    const { table } = await mountTable(
      {
        source: peopleSource().source,
        columns: columns,
        filters: { name: { label: 'Name', filter: () => control } },
      },
      { layout: 'table', 'filter-placement': 'dialog' },
    );

    await openFilters(table);
    await openDialog();

    // Still a child of the table (in its carrier), shown in the dialog.
    await vi.waitFor(() => expect(control.getBoundingClientRect().width).toBeGreaterThan(0));
    expect(control.closest('test-data-table')).toBe(table);

    const dialogBox = nativeDialog()!.getBoundingClientRect();
    const box = control.getBoundingClientRect();

    expect(box.left).toBeGreaterThan(dialogBox.left);
    expect(box.right).toBeLessThan(dialogBox.right);
    await clickButton('Cancel');
    await closed();
  });
});
