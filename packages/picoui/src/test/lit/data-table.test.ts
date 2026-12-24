import type { TemplateResult } from 'lit';
import { html, nothing } from 'lit';
import { AsyncDirective } from 'lit/async-directive.js';
import { directive } from 'lit/directive.js';
import { describe, expect, it, vi } from 'vitest';

import type { DataTableElement } from '../../main/index.js';
import type { TableController, TableControllerOptions } from '../../main/lit/index.js';
import { createDataTableController } from '../../main/lit/index.js';
import type { Person } from '../components/data-table/fixture.js';
import { button, click, peopleSource, settle } from '../components/data-table/fixture.js';
import { mount } from './helpers.js';

const { source } = peopleSource();

async function mountTable(
  options: Partial<TableControllerOptions<Person>>,
): Promise<{ table: DataTableElement; controller: TableController<Person> }> {
  const controller = createDataTableController<Person>({ source, columns: [{ key: 'name' }], ...options });
  const host = await mount(() => () =>
    html`<ui-data-table page-size="10" filter-placement="table" .controller=${controller}></ui-data-table>`
  );

  await settle();

  return { table: host.find<DataTableElement>('ui-data-table'), controller };
}

const contentTexts = (table: Element, selector: string) =>
  [...table.querySelectorAll(selector)].map((element) => element.textContent);

const name = (person: Person): TemplateResult => html`<b>${person.name}</b>`;

describe('the data table with Lit content', () => {
  it('renders the cells\' templates in the app\'s own DOM; a text is the table\'s own, a node stays one', async () => {
    const { table } = await mountTable({
      columns: [
        { key: 'name', render: name },
        { key: 'age', render: (person) => person.age },
        { key: 'city', render: (person) => Object.assign(document.createElement('i'), { textContent: person.city }) },
      ],
    });

    expect(contentTexts(table, 'b').slice(0, 2)).toEqual(['Person 01', 'Person 02']);
    expect(contentTexts(table, 'i')[0]).toBe('Berlin');
    expect(table.querySelectorAll('b')).toHaveLength(10);
    expect(table.shadowRoot!.textContent).toContain('20');
  });

  it('takes templates in its other places: the title, a row\'s details, an own filter', async () => {
    const onFilter = vi.fn();

    const { table } = await mountTable({
      title: () => html`<em class="title">People</em>`,
      renderDetail: (person) => (person.id === 'p1' ? html`<p class="detail">${person.city}</p>` : null),
      filters: {
        city: () => html`<button class="own-filter" @click=${onFilter}></button>`,
      },
    });

    expect(contentTexts(table, '.title')).toEqual(['People']);
    click(button(table, 'Show details'));
    await settle();
    expect(contentTexts(table, '.detail')).toEqual(['Berlin']);

    click(button(table, 'Filters'));
    await settle();
    table.querySelector<HTMLElement>('.own-filter')!.click();
    expect(onFilter).toHaveBeenCalledOnce();
  });

  it('takes other parts with templates by `update()`', async () => {
    const { table, controller } = await mountTable({ columns: [{ key: 'name', render: name }] });

    controller.update({ columns: [{ key: 'name', render: (person) => html`<u>${person.name}</u>` }] });
    await settle();
    controller.reload();
    await settle();

    expect(table.querySelectorAll('b')).toHaveLength(0);
    expect(table.querySelectorAll('u')).toHaveLength(10);
    expect(table.controller).toBe(controller);
  });

  it('disconnects the directives of rows that are gone', async () => {
    let connected = 0;

    const count = directive(
      class extends AsyncDirective {
        #counted = false;

        render() {
          this.#count(this.isConnected);

          return nothing;
        }

        override disconnected() {
          this.#count(false);
        }

        override reconnected() {
          this.#count(true);
        }

        #count(on: boolean) {
          connected += Number(on) - Number(this.#counted);
          this.#counted = on;
        }
      },
    );

    const { table, controller } = await mountTable({ columns: [{ key: 'name', render: () => html`${count()}` }] });

    expect(connected).toBe(10);
    controller.reload();
    await settle();
    expect(connected).toBe(10);
    table.remove();
    await settle();
    expect(connected).toBe(0);
  });
});
