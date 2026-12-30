import { inMemoryProvider, seed } from 'domain-spec';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { FilterValue } from 'picoui';

import {
  board,
  cancel,
  domain,
  meeting,
  membership,
  organization,
  person,
} from '../../../../domain-spec/src/test/model.js';
import type { SavedFilterStore } from '../../main/api/index.js';
import type { EntityListModel } from '../../main/list/entity-list.js';
import { createEntityList, listOptionsOf } from '../../main/list/entity-list.js';
import type { HashRouter } from '../../main/router/hash-router.js';
import { createHashRouter } from '../../main/router/hash-router.js';
import type { ViewKit } from '../../main/shared/view-kit.js';
import { plainPage, viewKitOf } from '../view-kit.js';

// The list without React: its content is a text.

let router: HashRouter;
let ends: (() => void)[] = [];

beforeEach(() => {
  history.pushState(null, '', '/');
  router = createHashRouter();
});

afterEach(() => {
  router.destroy();
  ends.forEach((end) => end());
  ends = [];
});

const kitOf = (parts: Partial<ViewKit<string>> = {}) => viewKitOf(router, parts);

const listed = (columns: readonly string[]) => ({
  moduleOf: () => ({ key: 'people', list: { columns }, page: plainPage }),
});

const follow = (list: EntityListModel<string>, listener: () => void = () => {}) => {
  const end = list.subscribe(listener);

  ends.push(end);

  return end;
};

const namesOf = (list: EntityListModel<string>) =>
  list.state().table.actions.flatMap((action) => ('key' in action ? [action.key] : []));

describe('an entity\'s list', () => {
  it('has the columns of the entity, of its module, or of its own', () => {
    const keys = (kit: ViewKit<string>, columns?: readonly string[]) =>
      createEntityList(kit, { entity: person, columns }).state().table.columns.map((column) => column.key);

    expect(keys(kitOf())).toEqual(['name', 'email', 'organization', 'boards']);
    expect(keys(kitOf(listed(['name', 'email'])))).toEqual(['name', 'email']);
    expect(keys(kitOf(listed(['name', 'email'])), ['email'])).toEqual(['email']);
  });

  it('shows a value as content, or what the app renders', async () => {
    const list = createEntityList(kitOf(), {
      entity: person,
      columns: ['organization', { field: 'name', render: ({ name }: { name: string }) => `${name}!` }],
    });
    const { source, columns } = list.state().table;
    const load = typeof source === 'function' ? source : source.load;
    const query = { page: 1, pageSize: 10, search: '', filters: {} };
    const { rows: [row] } = await load(query, new AbortController().signal);

    expect(columns.map((column) => row && column.render(row))).toEqual(['#/organization/o1', 'Ada!']);
  });

  it('keeps each part as it is until something of it is another one', () => {
    const kit = kitOf();
    const columns = ['name'];
    const list = createEntityList(kit, { entity: person, columns, title: 'People' });
    const before = list.state();

    list.update(kit, { entity: person, columns, title: 'People' });
    expect(list.state()).toBe(before);

    list.update(kit, { entity: person, columns, title: 'Members' });
    const after = list.state();

    expect(after.table.title).toBe('Members');
    expect(after.table.source).toBe(before.table.source);
    expect(after.table.columns).toBe(before.table.columns);
    expect(after.table.filters).toBe(before.table.filters);
    expect(after.table.actions).toBe(before.table.actions);
  });

  it('gives a relation its records as options once they are loaded, also of other columns', async () => {
    const kit = kitOf();
    const list = createEntityList(kit, { entity: person, columns: ['name'] });
    const listener = vi.fn();

    follow(list, listener);
    list.update(kit, { entity: person, columns: ['organization'] });

    const { filters } = list.state().table;

    await vi.waitFor(() => expect(list.state().table.filters).not.toBe(filters));
    expect(listener).toHaveBeenCalled();
    expect(Object.keys(list.state().table.filters)).toEqual(['organization']);
  });

  it('has no filter for what its own conditions fix', () => {
    const list = createEntityList(kitOf(), { entity: meeting, columns: ['title', 'board'], where: { board: 'b1' } });

    expect(Object.keys(list.state().table.filters)).toEqual(['title']);
  });

  it('has the filters it names, also of fields without a column', () => {
    const list = createEntityList(kitOf(), {
      entity: meeting,
      columns: ['title', 'status'],
      filters: ['start', 'title'],
    });
    const { filters } = list.state().table;

    expect(Object.keys(filters)).toEqual(['start', 'title']);
    expect(filters['start']).toMatchObject({ label: 'Start' });
    expect(filters['title']).not.toHaveProperty('label');
    expect(createEntityList(kitOf(), { entity: meeting, filters: [] }).state().table.filters).toEqual({});
  });

  it('has its module\'s filters, unless it has columns of its own', () => {
    const kit = kitOf({
      moduleOf: () => ({ key: 'people', list: { columns: ['name', 'email'], filters: ['email'] }, page: plainPage }),
    });
    const filtersOf = (columns?: readonly string[]) =>
      Object.keys(createEntityList(kit, { entity: person, columns }).state().table.filters);

    expect(filtersOf()).toEqual(['email']);
    expect(filtersOf(['name'])).toEqual(['name']);
  });

  it('gives a relation without a column its records as the options of its filter', async () => {
    const list = createEntityList(kitOf(), { entity: person, columns: ['name'], filters: ['organization'] });

    follow(list);

    const before = list.state().table.filters['organization'];

    await vi.waitFor(() => expect(list.state().table.filters['organization']).not.toBe(before));
  });

  it('has the entity\'s own filters by their names, of one value for their rule', async () => {
    const data = inMemoryProvider(domain, {
      seed: [
        seed(person, [{ id: 'p1', name: 'Ada', email: 'ada@example.com' }]),
        seed(board, [{ id: 'b1', name: 'Finance' }, { id: 'b2', name: 'Audit' }]),
        seed(membership, [{ id: 'm1', board: 'b1', person: 'p1', role: 'chair' }]),
        seed(
          meeting,
          ['b1', 'b2'].map((each) => ({
            id: `of-${each}`,
            board: each,
            title: each,
            start: Temporal.PlainDateTime.from('2026-03-01T10:00'),
          })),
        ),
      ],
    });
    const list = createEntityList(kitOf({ data }), { entity: meeting, columns: ['title'], filters: ['attendee'] });
    const { filters, source } = list.state().table;
    const load = typeof source === 'function' ? source : source.load;
    const idsOf = async (value: FilterValue) => {
      const query = { page: 1, pageSize: 10, search: '', filters: { attendee: value } };

      return (await load(query, new AbortController().signal)).rows.map(({ id }) => id);
    };

    expect(filters['attendee']).toMatchObject({ label: 'Attendee' });
    expect(await idsOf('p1')).toEqual(['of-b1']);
    expect(await idsOf(null)).toEqual(['of-b1', 'of-b2']);
  });

  it('refuses a filter of a field that has none', () => {
    const list = createEntityList(kitOf(), { entity: organization, filters: ['address'] });

    expect(() => list.state()).toThrow('"address"');
  });

  it('stays the same with lists and conditions written anew in each render', () => {
    const kit = kitOf();
    const options = () =>
      listOptionsOf({
        entity: meeting,
        columns: ['start', 'title'],
        hidden: ['title'],
        sort: { start: 'desc' },
        filters: ['start'],
        where: { status: { in: ['planned'] } },
      });
    const list = createEntityList(kit, options());
    const before = list.state();

    expect(before.table.defaultSort).toEqual({ key: 'start', direction: 'desc' });
    list.update(kit, options());
    expect(list.state()).toBe(before);
  });

  it('has the actions the entity allows', () => {
    const kit = kitOf();

    expect(namesOf(createEntityList(kit, { entity: person }))).toEqual(['new', 'open', 'edit', 'delete']);
    expect(namesOf(createEntityList(kit, { entity: board }))).toEqual(['new', 'edit', 'delete']);
    expect(namesOf(createEntityList(kit, { entity: membership, open: () => {} })))
      .toEqual(['new', 'open', 'edit', 'delete']);
    expect(namesOf(createEntityList(kit, { entity: meeting, actions: [cancel] }))).toContain('cancel');
  });

  it('has only the buttons it is told, and deletes the selected records', () => {
    const kit = kitOf();
    const told = { onNew: vi.fn(), onOpen: vi.fn(), removable: true };
    const list = createEntityList(kit, { entity: person, buttons: told });
    const remove = list.state().table.actions.find((action) => 'key' in action && action.key === 'delete');
    const rows = [{ id: 'p1' }, { id: 'p2' }];

    expect(namesOf(createEntityList(kit, { entity: person, buttons: {} }))).toEqual([]);
    expect(namesOf(list)).toEqual(['new', 'open', 'delete']);

    (remove as unknown as { onClick(rows: readonly unknown[]): void }).onClick(rows);
    expect(kit.flows.remove).toHaveBeenCalledWith(person, rows);
  });

  it('has the app\'s own buttons, and runs one on a double click by what there is', () => {
    const kit = kitOf();
    const show = vi.fn();
    const rowActions = [{ label: 'Show', onClick: show }];
    const defaultOf = (buttons: object) =>
      createEntityList(kit, { entity: person, buttons }).state().table.actions
        .flatMap((action) => ('default' in action && action.default === true ? [action] : []));
    const onEdit = vi.fn();

    expect(namesOf(createEntityList(kit, {
      entity: person,
      buttons: { onEdit, actions: [{ label: 'Import', onClick: vi.fn() }], rowActions },
    }))).toEqual(['action-0', 'row-action-0', 'edit']);

    expect(defaultOf({ onOpen: vi.fn(), onEdit, rowActions })).toMatchObject([{ key: 'open' }]);
    expect(defaultOf({ onEdit, rowActions })).toMatchObject([{ key: 'row-action-0' }]);
    expect(defaultOf({ onEdit })).toMatchObject([{ key: 'edit' }]);

    (defaultOf({ rowActions })[0] as unknown as { onClick(row: unknown): void }).onClick({ id: 'p1' });
    expect(show).toHaveBeenCalledWith({ id: 'p1' });
  });

  it('expands a row by what the app renders, and not where that is nothing', () => {
    const kit = kitOf();
    const detail = (row: Readonly<Record<string, unknown>>) =>
      (row['email'] !== undefined && `Mail: ${row['email']}`) as never;
    const { renderDetail } = createEntityList(kit, { entity: person, detail }).state().table;

    expect(renderDetail?.({ id: 'p1', email: 'a@b.c' } as never)).toBe('Mail: a@b.c');
    expect(renderDetail?.({ id: 'p2' } as never)).toBeNull();
  });

  it('opens a new record\'s page', async () => {
    const kit = kitOf();
    const list = createEntityList(kit, { entity: person, fixed: { organization: 'o1' } });
    const add = list.state().table.actions.find((action) => 'key' in action && action.key === 'new');

    (add as { onClick(): void }).onClick();
    await vi.waitFor(() => expect(router.state().path).toBe('/person/new'));

    expect(kit.flows.create).toHaveBeenCalledWith(person, { fixed: { organization: 'o1' } });
  });
});

describe('a list\'s saved filters', () => {
  const storeOf = () => {
    const names: string[] = [];

    return {
      list: vi.fn(async () => names.map((name) => ({ id: name, name, filters: {}, shared: false }))),
      save: vi.fn(async (_list: string, name: string) => void names.push(name)),
      remove: vi.fn(async () => {}),
    } satisfies SavedFilterStore;
  };

  it('are loaded for a list with a name, and again after a change', async () => {
    const store = storeOf();
    const list = createEntityList(kitOf({ savedFilters: store }), { entity: person, name: 'people' });

    follow(list);
    await list.state().settings.savedFilters?.save('Mine', {}, { shared: false });

    expect(store.save).toHaveBeenCalledWith('people', 'Mine', {}, false);
    expect(list.state().settings.savedFilters?.items.map((item) => item.name)).toEqual(['Mine']);
    expect(list.state().settings.savedFilters?.items[0]).toMatchObject({ removable: true });
  });

  it('are not there without a name or a port', () => {
    const store = storeOf();

    expect(createEntityList(kitOf({ savedFilters: store }), { entity: person }).state().settings)
      .not.toHaveProperty('savedFilters');
    expect(createEntityList(kitOf(), { entity: person, name: 'people' }).state().settings)
      .not.toHaveProperty('savedFilters');
  });
});
