import { choice, defineDomain, entity, inMemoryProvider, onlyIf, seed, text } from 'domain-spec';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { board, domain, meeting, membership, organization, person } from '../../../../domain-spec/src/test/model.js';
import { createDataCache } from '../../main/data/data-cache.js';
import { changesOf } from '../../main/data/data-changes.js';
import type { EntityRecordModel, EntityRecordOptions, EntityRecordState } from '../../main/record/entity-record.js';
import { createEntityRecord } from '../../main/record/entity-record.js';
import type { FlowsKit } from '../../main/record/flows.js';
import { createRecordFlows } from '../../main/record/flows.js';
import type { PlacedGrid, RecordPart } from '../../main/record/placed-fields.js';
import type { HashRouter } from '../../main/router/hash-router.js';
import { createHashRouter } from '../../main/router/hash-router.js';
import type { ViewKit } from '../../main/shared/view-kit.js';
import { createTexts } from '../../main/texts/texts.js';
import { plainPage, viewKitOf } from '../view-kit.js';

// The record without React: its content is a text; its form is in no document.

let router: HashRouter;
let ends: (() => void)[] = [];

beforeEach(() => {
  router = createHashRouter();
});

afterEach(() => {
  router.destroy();
  ends.forEach((end) => end());
  ends = [];
});

const address = { street: 'Main St 1', city: 'Bonn', country: 'de' } as const;

/** The views' kit with the real flows. */
function setUp(parts: Partial<ViewKit<string>> = {}) {
  const data = inMemoryProvider(domain, {
    seed: [
      seed(organization, [{ id: 'o1', name: 'Acme', address }, { id: 'o2', name: 'Umbrella' }]),
      seed(person, [{ id: 'p1', name: 'Ada', email: 'ada@example.com', organization: 'o1' }]),
      seed(board, [{ id: 'b1', name: 'Audit' }]),
      seed(membership, [{ id: 'm1', board: 'b1', person: 'p1', role: 'chair' }]),
      seed(meeting, [{
        id: 't1',
        board: 'b1',
        title: 'Budget',
        start: Temporal.PlainDateTime.from('2026-12-01T09:00'),
        status: 'planned',
      }]),
    ],
  });
  const cache = createDataCache(domain);
  const success = vi.fn();
  const confirm = vi.fn(async () => ({ canceled: false }));

  const flows = createRecordFlows({
    texts: createTexts(undefined, {}),
    changes: changesOf(data, cache),
    dialogs: { scope: () => ({ confirm, [Symbol.dispose]: () => {} }) },
    toasts: { success, error: vi.fn() },
    formOf: () => undefined,
  } as unknown as FlowsKit<string>);

  return { kit: viewKitOf(router, { data, cache, flows, ...parts }), data, success, confirm };
}

async function opened(kit: ViewKit<string>, options: EntityRecordOptions<string>): Promise<EntityRecordModel<string>> {
  const model = createEntityRecord(kit, options);

  ends.push(model.subscribe(() => {}));
  expect(model.state().kind).toBe('pending');
  await vi.waitFor(() => expect(model.state().kind).not.toBe('pending'));

  return model;
}

/** The fields as a text: `| ` before one beside the one before it, `# …:` a heading, `{…}` a tab, `<…>` sections side by side. */
function textOf<Item>(parts: readonly RecordPart<Item>[], itemText: (item: Item) => string): string {
  return parts.map((part) => {
    switch (part.kind) {
      case 'grid':
        return gridText(part.grid, itemText);

      case 'beside':
        return `<${part.grids.map((grid) => gridText(grid, itemText)).join(' || ')}>`;

      case 'tabs':
        return part.tabs.map(({ label, parts }) => `{${label}: ${textOf(parts, itemText)}}`).join(' ');
    }
  }).join('; ');
}

const gridText = <Item>({ sections }: PlacedGrid<Item>, itemText: (item: Item) => string): string =>
  sections
    .map(({ heading, fields }) =>
      `${heading === undefined ? '' : `# ${heading}: `}${
        fields.map(({ item, place }) => `${place === 'next' ? '| ' : ''}${itemText(item)}`).join('; ')
      }`
    )
    .join('; ');

function contentOf(state: EntityRecordState<string>): string {
  switch (state.kind) {
    case 'fields':
      return textOf(state.fields, ({ label, value }) => `${label}: ${value}`);

    case 'form':
      return state.parts.kind === 'own'
        ? state.parts.content
        : textOf(
          state.parts.fields,
          (entry) => (entry.kind === 'input' ? `[${entry.key}]` : `${entry.field.label}: ${entry.field.value}`),
        );

    default:
      return state.kind;
  }
}

/** The form while it is edited, to type in. */
function edited(kit: ViewKit<string>, model: EntityRecordModel<string>) {
  const editForm = vi.spyOn(kit.flows, 'editForm');

  model.edit();

  const { form } = editForm.mock.results[0]?.value as ReturnType<typeof kit.flows.editForm>;

  editForm.mockRestore();

  return form;
}

describe('a record that is edited in its place', () => {
  it('shows every field, the title first, and a form field for those that may change', async () => {
    const { kit } = setUp();
    const model = await opened(kit, { entity: person, id: 'p1' });

    expect(contentOf(model.state())).toBe(
      'Name: Ada; Email: mailto:ada@example.com; Organization: #/organization/o1; Boards: Audit',
    );
    expect(model.state()).toMatchObject({ kind: 'fields', editable: true });
    model.edit();
    expect(contentOf(model.state())).toBe('[name]; [email]; [organization]; Boards: Audit');
  });

  it('shows the fields of its module\'s page', async () => {
    const page = { ...plainPage, fields: ['email'] };
    const { kit } = setUp({ moduleOf: () => ({ key: 'people', list: {}, page }) });
    const model = await opened(kit, { entity: person, id: 'p1' });

    expect(contentOf(model.state())).toBe('Name: Ada; Email: mailto:ada@example.com');
  });

  it('shows and edits the named fields, a read-only one only shown, a group as a whole', async () => {
    const { kit } = setUp();
    const model = await opened(kit, { entity: meeting, id: 't1', fields: ['title', 'status', 'items'] });

    expect(contentOf(model.state())).toBe('Title: Budget; Status: Planned; Items: 0');
    model.edit();
    expect(contentOf(model.state())).toBe('[title]; Status: Planned; Items: 0');

    const other = await opened(kit, { entity: organization, id: 'o1', fields: ['address.city', 'address.street'] });

    other.edit();
    expect(contentOf(other.state())).toBe('[address]');
  });

  it('shows other fields than its form has, an empty one as a dash', async () => {
    const { kit } = setUp();
    const model = await opened(kit, { entity: board, id: 'b1', shown: ['description'] });

    expect(contentOf(model.state())).toBe('Description: –');
    model.edit();
    expect(contentOf(model.state())).toBe('[name]; [description]');
  });

  it('keeps rows and sections while it is edited', async () => {
    const { kit } = setUp();
    const model = await opened(kit, {
      entity: meeting,
      id: 't1',
      fields: ['title', ['start', 'status'], { section: 'schedule', fields: [['board', 'items'], 'start'] }],
    });

    expect(contentOf(model.state())).toMatch(
      /^Title: Budget; Start: .*; \| Status: Planned; # Schedule: Board: Audit; \| Items: 0; Start: /,
    );
    expect(model.state()).toMatchObject({ fields: [{ kind: 'grid', grid: { columns: 2 } }] });
    model.edit();
    // Each field once.
    expect(contentOf(model.state())).toBe(
      '[title]; [start]; | Status: Planned; # Schedule: [board]; | Items: 0',
    );
  });

  it('has sections side by side and tabs, whose open one stays while it is edited', async () => {
    const { kit } = setUp();
    const model = await opened(kit, {
      entity: person,
      id: 'p1',
      fields: [
        [{ section: 'who', fields: ['name'] }, { section: 'contact', fields: ['email'] }],
        { tab: 'work', fields: [{ section: 'employer', fields: ['organization'] }] },
        { tab: 'more', fields: ['boards'] },
      ],
    });

    expect(contentOf(model.state())).toBe(
      '<# Who: Name: Ada || # Contact: Email: mailto:ada@example.com>; '
        + '{Work: # Employer: Organization: #/organization/o1} {More: Boards: Audit}',
    );
    model.openTab('1', 'more');
    model.edit();
    expect(contentOf(model.state())).toBe(
      '<# Who: [name] || # Contact: [email]>; {Work: # Employer: [organization]} {More: Boards: Audit}',
    );
    expect(model.state()).toMatchObject({ openTabs: new Map([['1', 'more']]) });
  });

  it('shows a section only while one of its fields is asked for', async () => {
    const task = entity('task', {
      fields: {
        title: text({ required: true }),
        state: choice(['open', 'dropped'], { required: true }),
        reason: onlyIf((values) => values['state'] === 'dropped', text()),
      },
      title: 'title',
    });
    const tasks = defineDomain({ entities: [task] });
    const data = inMemoryProvider(tasks, { seed: [seed(task, [{ id: 'a', title: 'Print', state: 'open' }])] });
    const kit = viewKitOf(router, { data, cache: createDataCache(tasks) });
    const model = await opened(kit, {
      entity: task,
      id: 'a',
      fields: ['title', 'state', { section: 'why', fields: ['reason'] }],
    });

    expect(contentOf(model.state())).toBe('Title: Print; State: Open');

    const form = edited(kit, model);

    expect(contentOf(model.state())).toBe('[title]; [state]');
    form.core.change('state', 'dropped');
    expect(contentOf(model.state())).toBe('[title]; [state]; # Why: [reason]');
  });

  it('has the module\'s form without its rows', async () => {
    const { kit } = setUp();
    const { editForm } = kit.flows;

    kit.flows.editForm = (entity, record) =>
      editForm(entity, record, [['name', { field: 'email', render: () => '' }], {
        section: 'work',
        fields: ['organization'],
      }]);

    const model = await opened(kit, { entity: person, id: 'p1' });

    model.edit();
    expect(contentOf(model.state())).toBe('[name]; [email]; [organization]; Boards: Audit');
  });

  it('edits only a link\'s own fields', async () => {
    const { kit } = setUp();
    const model = await opened(kit, { entity: membership, id: 'm1' });

    model.edit();
    expect(contentOf(model.state())).toBe('Board: Audit; Person: #/person/p1; [role]');
  });

  it('cannot be edited without the right, nor without a field that may change', async () => {
    const { kit, data } = setUp();
    const readOnly = await opened(kit, { entity: meeting, id: 't1', fields: ['status'] });

    expect(readOnly.state()).toMatchObject({ kind: 'fields', editable: false });

    const get = data.get;

    vi.spyOn(data, 'get').mockImplementation(async (...args) => ({ ...await get(...args), can: { edit: false } }));

    const model = await opened(kit, { entity: person, id: 'p1' });

    expect(model.state()).toMatchObject({ editable: false });
    model.edit();
    expect(model.state().kind).toBe('fields');
  });

  it('is saved, and shows what was saved', async () => {
    const { kit, data, success } = setUp();
    const model = await opened(kit, { entity: person, id: 'p1', fields: ['name'] });
    const form = edited(kit, model);

    form.core.change('name', 'Ada Lovelace');
    await model.save();

    expect(contentOf(model.state())).toBe('Name: Ada Lovelace');
    expect(success).toHaveBeenCalledWith('"Ada Lovelace" was saved.');
    // What the form leaves out stays.
    expect(await data.get(person, 'p1')).toMatchObject({ email: 'ada@example.com', organization: 'o1' });
  });

  it('stays a form while a field is invalid', async () => {
    const { kit, success } = setUp();
    const model = await opened(kit, { entity: person, id: 'p1' });

    edited(kit, model).core.change('name', '');
    await model.save();

    expect(model.state().kind).toBe('form');
    expect(success).not.toHaveBeenCalled();
  });

  it('shows a conflict, and once given up the record as the other one saved it', async () => {
    const { kit, data } = setUp();
    const model = await opened(kit, { entity: person, id: 'p1', fields: ['name'] });
    const { version, ...values } = await data.get(person, 'p1');

    edited(kit, model).core.change('name', 'Mine');
    await data.update(person, 'p1', { ...values, name: 'Theirs' }, version);
    await model.save();

    expect(model.state()).toMatchObject({ kind: 'form', formError: expect.stringContaining('Someone else') });
    await model.cancel();
    await vi.waitFor(() => expect(contentOf(model.state())).toBe('Name: Theirs'));
  });

  it('asks before changes go', async () => {
    const { kit, confirm } = setUp();
    const model = await opened(kit, { entity: person, id: 'p1', fields: ['name'] });

    model.edit();
    await model.cancel();
    expect(confirm).not.toHaveBeenCalled();
    expect(model.state().kind).toBe('fields');

    edited(kit, model).core.change('name', 'Other');
    confirm.mockResolvedValueOnce({ canceled: true });
    await model.cancel();
    expect(model.state().kind).toBe('form');
    await model.cancel();
    expect(contentOf(model.state())).toBe('Name: Ada');
  });

  it('asks before its page is left with changes', async () => {
    const { kit, confirm } = setUp();
    const model = await opened(kit, { entity: person, id: 'p1', fields: ['name'] });
    const form = edited(kit, model);

    router.navigate('/a');
    expect(router.state().path).toBe('/a');

    form.core.change('name', 'Other');
    confirm.mockResolvedValueOnce({ canceled: true });
    router.navigate('/b');
    await vi.waitFor(() => expect(confirm).toHaveBeenCalledOnce());
    await new Promise((resolve) => setTimeout(resolve));
    expect(router.state().path).toBe('/a');
    expect(model.state().kind).toBe('form');

    router.navigate('/b');
    await vi.waitFor(() => expect(router.state().path).toBe('/b'));
    expect(contentOf(model.state())).toBe('Name: Ada');
  });

  it('asks nothing once nobody shows it', async () => {
    const { kit, confirm } = setUp();
    const model = await opened(kit, { entity: person, id: 'p1', fields: ['name'] });

    edited(kit, model).core.change('name', 'Other');
    ends.forEach((end) => end());
    router.navigate('/c');
    expect(router.state().path).toBe('/c');
    expect(confirm).not.toHaveBeenCalled();
  });

  it('is left once it is saved, not when that fails', async () => {
    const { kit, data, confirm } = setUp();
    const model = await opened(kit, { entity: person, id: 'p1', fields: ['name'] });
    const update = vi.spyOn(data, 'update').mockRejectedValueOnce(new Error('off'));

    edited(kit, model).core.change('name', 'Other');
    void model.save();
    router.navigate('/d');
    await vi.waitFor(() => expect(model.state()).toMatchObject({ kind: 'form', submitting: false }));
    await new Promise((resolve) => setTimeout(resolve));
    expect(router.state().path).not.toBe('/d');

    void model.save();
    router.navigate('/d');
    await vi.waitFor(() => expect(router.state().path).toBe('/d'));
    expect(update).toHaveBeenCalledTimes(2);
    expect(confirm).not.toHaveBeenCalled();
    expect(contentOf(model.state())).toBe('Name: Other');
  });

  it('starts anew with another record, and says when there is none', async () => {
    const { kit } = setUp();
    const model = await opened(kit, { entity: organization, id: 'o1', fields: ['name'] });

    model.edit();
    model.update(kit, { entity: organization, id: 'o2', fields: ['name'] });
    await vi.waitFor(() => expect(contentOf(model.state())).toBe('Name: Umbrella'));
    model.update(kit, { entity: organization, id: 'o9' });
    await vi.waitFor(() => expect(model.state().kind).toBe('missing'));
  });
});
