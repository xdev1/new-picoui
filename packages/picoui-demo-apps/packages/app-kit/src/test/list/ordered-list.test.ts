import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { RowGroup, RowMove, TableAction } from 'picoui';

import { createDataCache } from '../../main/data/data-cache.js';
import { createDefinitions } from '../../main/dsl/app.js';
import {
  action,
  belongsTo,
  defineDomain,
  entity,
  fields,
  inMemoryProvider,
  longText,
  number,
  onSave,
  seed,
  text,
} from '../../main/index.js';
import type { EntityListModel, EntityListOptions } from '../../main/list/entity-list.js';
import { createEntityList } from '../../main/list/entity-list.js';
import type { RecordRow } from '../../main/list/row-source.js';
import type { HashRouter } from '../../main/router/hash-router.js';
import { createHashRouter } from '../../main/router/hash-router.js';
import type { ViewKit } from '../../main/shared/view-kit.js';
import { viewKitOf } from '../view-kit.js';

// A project's tasks in its phases, both with an order of their own.
const project = entity('project', { fields: { name: text({ required: true }) }, title: 'name' });

const phase = entity('phase', {
  fields: {
    project: belongsTo(() => project, { required: true, onDelete: 'cascade' }),
    name: text({ required: true }),
  },
  title: 'name',
  order: 'project',
});

const task = entity('task', {
  fields: {
    project: belongsTo(() => project, { required: true, onDelete: 'cascade' }),
    phase: belongsTo(() => phase, { onDelete: 'clear' }),
    name: text({ required: true }),
    hours: number({ default: 1 }),
    note: longText(),
    saves: number({ readOnly: true, default: 0 }),
  },
  title: 'name',
  order: 'project',
});

const report = action(task, 'report', { params: fields({ note: longText() }), run: (_task, { note }) => ({ note }) });

const domain = defineDomain({
  entities: [project, phase, task],
  rules: [onSave(task, (record) => ({ saves: (record.saves ?? 0) + 1 }))],
});

const where = { project: 'p1' };

const dataOf = (phases = true) =>
  inMemoryProvider(domain, {
    seed: [
      seed(project, [{ id: 'p1', name: 'One' }, { id: 'p2', name: 'Two' }]),
      seed(phase, [
        ...(phases ? [{ id: 'f1', project: 'p1', name: 'Plan' }, { id: 'f2', project: 'p1', name: 'Build' }] : []),
        { id: 'f9', project: 'p2', name: 'Other project' },
      ]),
      seed(task, [
        { id: 't1', project: 'p1', name: 'Loose', hours: 5 },
        { id: 't2', project: 'p1', name: 'Sketch', hours: 2, note: 'By hand', ...(phases ? { phase: 'f1' } : {}) },
        { id: 't3', project: 'p1', name: 'Budget', hours: 3, ...(phases ? { phase: 'f1' } : {}) },
        { id: 't9', project: 'p2', name: 'Not here' },
      ]),
    ],
  });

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

const kitOf = (data = dataOf()) =>
  viewKitOf(router, { data, cache: createDataCache(domain), moduleOf: () => undefined });

const grouped = { entity: task, where, fixed: where, group: 'phase', numbered: true } as const;

/** The list once its groups are loaded. */
async function listOf(kit: ViewKit<string>, options: EntityListOptions<string> = grouped) {
  const list = createEntityList(kit, options);

  ends.push(list.subscribe(() => {}));
  await vi.waitFor(() => expect(list.state().kind).not.toBe('loading'));

  return list;
}

function pageOf(list: EntityListModel<string>, search = '') {
  const { source } = list.state().table;

  if (typeof source === 'function') {
    throw new Error('The source is an object.');
  }

  return source.load({ page: 1, pageSize: 1000, search, filters: {}, sort: undefined }, new AbortController().signal);
}

const numbersOf = (rows: readonly RecordRow[]) => rows.map((row) => `${String(row['$number'])} ${String(row['name'])}`);

const headerOf = (list: EntityListModel<string>, key: string) =>
  list.state().table.renderGroup?.({ key, rows: [], total: 0 } satisfies RowGroup<RecordRow>);

const actionOf = (list: EntityListModel<string>, key: string) =>
  list.state().table.actions.find((each) => 'key' in each && each.key === key) as
    | Extract<TableAction<RecordRow>, { key: string }> & { default?: boolean; label?: string; show?: string }
    | undefined;

describe('records with an order of their own', () => {
  it('are in their groups, numbered, also the empty ones, those in none last', async () => {
    const list = await listOf(kitOf());
    const { rows, groups } = await pageOf(list);

    expect(list.state().kind).toBe('grouped');
    expect(numbersOf(rows)).toEqual(['1.1 Sketch', '1.2 Budget', '3.1 Loose']);
    expect(groups).toEqual([{ key: 'f1', total: 2 }, { key: 'f2', total: 0 }, { key: '', total: 1 }]);
    expect(['f1', 'f2', ''].map((key) => headerOf(list, key))).toEqual(['1. Plan', '2. Build', '3. Other']);
  });

  it('show the sum of a group in its header', async () => {
    const list = await listOf(kitOf(), { ...grouped, sum: 'hours' });

    expect(headerOf(list, 'f1')).toBe('1. Plan 5');
  });

  it('are one numbered list while there is no group, whose form does not ask for one', async () => {
    const kit = kitOf(dataOf(false));
    const list = await listOf(kit);

    expect(list.state().kind).toBe('flat');
    expect(list.state().table.groupBy).toBeUndefined();
    expect(numbersOf((await pageOf(list)).rows)).toEqual(['1 Loose', '2 Sketch', '3 Budget']);

    (actionOf(list, 'new') as unknown as { onClick: () => void }).onClick();
    expect(kit.flows.create).toHaveBeenCalledWith(task, { fixed: { project: 'p1', phase: undefined } });
  });

  it('keep their numbers in a search, without the groups that have no match', async () => {
    const list = await listOf(kitOf());
    const { rows, groups } = await pageOf(list, ' budget ');

    expect(numbersOf(rows)).toEqual(['1.2 Budget']);
    expect(groups).toEqual([{ key: 'f1', total: 2 }]);
  });

  it('are all on one page, not sorted and not filtered, without the parent\'s column', async () => {
    const { table, settings } = (await listOf(kitOf(), { entity: task, where })).state();

    expect(settings).toMatchObject({ pageSize: 1000, layout: 'table' });
    expect(table.filters).toEqual({});
    expect(table.columns.map((column) => column.key)).not.toContain('project');
    expect(table.columns.some((column) => column.sortable)).toBe(false);
  });

  it('are an ordinary list where the list is not one parent\'s', () => {
    const { table, settings } = createEntityList(kitOf(), { entity: task }).state();

    expect(table.reorder).toBeUndefined();
    expect(settings.pageSize).toBe(50);
  });

  it('expand to the fields that have a value', async () => {
    const list = await listOf(kitOf(), { ...grouped, detail: ['note'] });
    const { rows } = await pageOf(list);

    expect(rows.map((row) => list.state().table.renderDetail?.(row))).toEqual(['Note: By hand', null, null]);
  });
});

describe('a dragged record', () => {
  const drag = async (move: { row: string; group?: string; after?: string; before?: string }) => {
    const kit = kitOf();
    const list = await listOf(kit);
    const { rows } = await pageOf(list);
    const rowOf = (id: string | undefined) => rows.find((row) => row.id === id);

    await list.state().table.reorder?.({
      row: rowOf(move.row),
      group: move.group,
      after: rowOf(move.after),
      before: rowOf(move.before),
    } as RowMove<RecordRow>);

    return vi.mocked(kit.flows.move).mock.calls;
  };

  it('goes beside its neighbor of the same group', async () => {
    expect(await drag({ row: 't3', group: 'f1', before: 't2' })).toEqual([[task, 't3', { before: 't2' }]]);
  });

  it('gets another group, beside its neighbor there and not that of the group before', async () => {
    expect(await drag({ row: 't2', group: '', after: 't3', before: 't1' }))
      .toEqual([[task, 't2', { before: 't1', values: { phase: undefined } }]]);
  });

  it('gets an empty group without a neighbor', async () => {
    expect(await drag({ row: 't1', group: 'f2', after: 't3' })).toEqual([[task, 't1', { values: { phase: 'f2' } }]]);
  });
});

describe('the actions of a list in a tab', () => {
  it('have the list of the groups', async () => {
    const kit = kitOf();
    const manage = actionOf(await listOf(kit), 'manage');

    expect(manage?.label).toBe('Manage phases');
    (manage as unknown as { onClick: () => void }).onClick();
    expect(kit.flows.manage).toHaveBeenCalledWith(phase, where);
  });

  it('are done by a double click where a row opens nothing: the first on one record, else "Edit"', async () => {
    const view = { action: report, icon: 'url(x)', width: 'wide', maximizable: true } as const;
    const kit = kitOf();
    const withAction = await listOf(kit, { ...grouped, actions: [view] });
    const without = await listOf(kit);
    const row = (await pageOf(withAction)).rows[0];

    expect(actionOf(withAction, 'report')).toMatchObject({ default: true, show: 'both' });
    expect(actionOf(withAction, 'edit')?.default).toBe(false);
    expect(actionOf(without, 'edit')?.default).toBe(true);

    (actionOf(withAction, 'report') as unknown as { onClick: (row: unknown) => void }).onClick(row);
    expect(kit.flows.run).toHaveBeenCalledWith(report, [row], { width: 'wide', maximizable: true });
  });
});

describe('the backend in memory', () => {
  const tasksOf = async (data: ReturnType<typeof dataOf>) =>
    (await data.find(task, { where })).records.map(({ id, phase, saves }) => `${id} ${phase ?? '-'} ${saves}`);

  it('moves a record with the values it gets there, which is no save', async () => {
    const data = dataOf();

    await data.move(task, 't1', { after: 't2', values: { phase: 'f1' } });
    expect(await tasksOf(data)).toEqual(['t2 f1 0', 't1 f1 0', 't3 f1 0']);

    await data.move(task, 't1', { values: { phase: undefined } });
    expect(await tasksOf(data)).toEqual(['t2 f1 0', 't1 - 0', 't3 f1 0']);
  });

  it('changes nothing when the place is refused', async () => {
    const data = dataOf();

    await expect(data.move(task, 't1', { after: 't9', values: { phase: 'f1' } })).rejects.toMatchObject({
      kind: 'invalid',
    });
    expect(await tasksOf(data)).toEqual(['t1 - 0', 't2 f1 0', 't3 f1 0']);
  });

  it('saves the records a delete leaves without a relation', async () => {
    const data = dataOf();

    await data.remove(phase, ['f1']);
    expect(await tasksOf(data)).toEqual(['t1 - 0', 't2 - 1', 't3 - 1']);
  });
});

describe('a tab\'s groups in the app\'s description', () => {
  const { defineApp, entityModule, related } = createDefinitions<string>((value) => 'setup' in value);
  const appWith = (list: Parameters<typeof related>[1]) => () =>
    defineApp({
      domain,
      title: 'Projects',
      modules: { projects: entityModule(project, { page: { tabs: { tasks: related(task, list) } } }) },
    });

  it('are records with an order within the same record', () => {
    expect(appWith({ group: 'phase', sum: 'hours', actions: [report] })).not.toThrow();
    expect(appWith({ group: 'project' })).toThrow('need an `order` within "project"');
    expect(appWith({ group: 'name' })).toThrow('need an `order`');
    expect(appWith({ sum: 'hours' })).toThrow('there is no `group`');
  });
});
