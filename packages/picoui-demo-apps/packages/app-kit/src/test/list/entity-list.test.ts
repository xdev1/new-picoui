import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { SavedFilterStore } from '../../main/api/index.js';
import type { EntityListModel } from '../../main/list/entity-list.js';
import { createEntityList } from '../../main/list/entity-list.js';
import type { HashRouter } from '../../main/router/hash-router.js';
import { createHashRouter } from '../../main/router/hash-router.js';
import type { ViewKit } from '../../main/shared/view-kit.js';
import { board, cancel, meeting, membership, person } from '../model.js';
import { viewKitOf } from '../view-kit.js';

// The list without a framework: its content is a text.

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

const listed = (columns: readonly string[]) => ({ moduleOf: () => ({ key: 'people', list: { columns } }) });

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

  it('shows a value as the stack\'s content, or what the app renders', async () => {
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

  it('has the actions the entity allows', () => {
    const kit = kitOf();

    expect(namesOf(createEntityList(kit, { entity: person }))).toEqual(['new', 'open', 'edit', 'delete']);
    expect(namesOf(createEntityList(kit, { entity: board }))).toEqual(['new', 'edit', 'delete']);
    expect(namesOf(createEntityList(kit, { entity: membership, open: () => {} })))
      .toEqual(['new', 'open', 'edit', 'delete']);
    expect(namesOf(createEntityList(kit, { entity: meeting, actions: [cancel] }))).toContain('cancel');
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
