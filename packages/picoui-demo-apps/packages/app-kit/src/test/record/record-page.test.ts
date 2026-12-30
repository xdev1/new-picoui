import { inMemoryProvider, seed } from 'domain-spec';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  approve,
  board,
  cancel,
  domain,
  meeting,
  membership,
  organization,
  person,
} from '../../../../domain-spec/src/test/model.js';
import type { RecordPageModel, RecordPageOptions, RecordPageState } from '../../main/record/record-page.js';
import { createRecordPage } from '../../main/record/record-page.js';
import type { HashRouter } from '../../main/router/hash-router.js';
import { createHashRouter } from '../../main/router/hash-router.js';
import type { ViewKit } from '../../main/shared/view-kit.js';
import { viewKitOf } from '../view-kit.js';

// The page without React: its content is a text.

type Page = Extract<RecordPageState<string>, { kind: 'page' }>;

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

const kitOf = (parts: Partial<ViewKit<string>> = {}) =>
  viewKitOf(router, {
    data: inMemoryProvider(domain, {
      seed: [
        seed(organization, [{ id: 'o1', name: 'Acme' }]),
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
    }),
    ...parts,
  });

const plain = { subtitle: [], actions: [] };

const personPage: RecordPageOptions<string> = {
  module: 'people',
  entity: person,
  page: plain,
  id: 'p1',
  tab: undefined,
};

async function opened(kit: ViewKit<string>, options: RecordPageOptions<string>): Promise<RecordPageModel<string>> {
  const model = createRecordPage(kit, options);

  ends.push(model.subscribe(() => {}));
  expect(model.state().kind).toBe('pending');
  await vi.waitFor(() => expect(model.state().kind).not.toBe('pending'));

  return model;
}

function pageOf(model: RecordPageModel<string>): Page {
  const state = model.state();

  if (state.kind !== 'page') {
    throw new Error(`The page is "${state.kind}".`);
  }

  return state;
}

describe('a record\'s page', () => {
  it('has the title, the subtitle\'s fields with a value, and every field below', async () => {
    const page = pageOf(
      await opened(kitOf(), {
        ...personPage,
        page: { ...plain, subtitle: ['organization', { field: 'email', render: () => 'mail' }] },
      }),
    );

    expect(page.title).toBe('Ada');
    expect(page.subtitle.map((field) => field.value)).toEqual(['#/organization/o1', 'mail']);
    expect(page.content).toEqual({
      kind: 'record',
      record: { entity: person, id: 'p1', shown: ['email', 'organization', 'boards'] },
    });
  });

  it('shows the module\'s fields, and leaves an empty one out of the subtitle', async () => {
    const page = pageOf(
      await opened(kitOf(), {
        ...personPage,
        entity: board,
        id: 'b1',
        page: { ...plain, subtitle: ['description'], fields: ['description'] },
      }),
    );

    expect(page.subtitle).toEqual([]);
    expect(page.content).toMatchObject({ record: { shown: ['description'] } });
  });

  it('is missing without its record', async () => {
    expect((await opened(kitOf(), { ...personPage, id: 'nobody' })).state()).toEqual({ kind: 'missing' });
  });

  it('is the app\'s own, with the record', async () => {
    const component = ({ name }: { name: string }) => `Own ${name}`;

    expect((await opened(kitOf(), { ...personPage, page: { ...plain, component } })).state())
      .toEqual({ kind: 'own', content: 'Own Ada' });
  });

  it('disables what is not possible', async () => {
    const page = pageOf(
      await opened(kitOf(), {
        ...personPage,
        entity: meeting,
        id: 't1',
        page: { ...plain, actions: [cancel, approve] },
      }),
    );

    expect(page.actions.map(({ key, disabled }) => [key, disabled]))
      .toEqual([['delete', false], ['cancel', false], ['approve', true]]);
  });

  it('has "Edit" in its header only with an overview of the app\'s own', async () => {
    const fields = ({ name }: { name: string }) => `Own ${name}`;
    const kit = kitOf();
    const page = pageOf(await opened(kit, { ...personPage, page: { ...plain, fields } }));

    expect(page.content).toEqual({ kind: 'own', content: 'Own Ada' });
    expect(page.actions.map(({ key }) => key)).toEqual(['edit', 'delete']);
    await page.actions[0]?.run();
    expect(kit.flows.edit).toHaveBeenCalled();
  });

  it('leads to its module\'s list once its record is deleted', async () => {
    const kit = kitOf();
    const remove = pageOf(await opened(kit, personPage)).actions.find((action) => action.key === 'delete');

    router.navigate('/people/p1');
    vi.mocked(kit.flows.remove).mockResolvedValueOnce(false);
    await remove?.run();
    expect(router.state().path).toBe('/people/p1');

    await remove?.run();
    expect(router.state().path).toBe('/people');
  });

  it('is the same object until its record is another one', async () => {
    const kit = kitOf();
    const model = await opened(kit, personPage);
    const before = model.state();

    model.update(kit, { ...personPage });
    expect(model.state()).toBe(before);

    const record = await kit.data.get(person, 'p1', new AbortController().signal);

    await kit.data.update(person, 'p1', { ...record, name: 'Ada L.' }, record.version);
    await kit.cache.refresh([person]);
    expect(pageOf(model).title).toBe('Ada L.');
  });
});

describe('a record page\'s tabs', () => {
  it('are one per relation that points to the entity', async () => {
    const page = pageOf(await opened(kitOf(), { ...personPage, entity: organization, id: 'o1', tab: 'person' }));

    expect(page.tabs.map((tab) => tab.key)).toEqual(['overview', 'person']);
    expect(page.tab).toBe('person');
    expect(page.content).toMatchObject({
      kind: 'list',
      list: {
        entity: person,
        where: { organization: 'o1' },
        fixed: { organization: 'o1' },
        columns: ['name', 'email', 'boards'],
      },
    });
  });

  it('show a link\'s other side, and open its record', async () => {
    const page = pageOf(await opened(kitOf(), { ...personPage, entity: board, id: 'b1', tab: 'person' }));

    if (page.content.kind !== 'list') {
      throw new Error('No list.');
    }

    expect(page.content.list).toMatchObject({
      entity: membership,
      columns: ['person', 'role'],
      sort: { field: 'role' },
    });
    page.content.list.open?.({ id: 'm1', version: '1', can: {}, refs: {}, person: 'p1' });
    expect(router.state().path).toBe('/person/p1');
  });

  it('are the module\'s: its lists and the app\'s own', async () => {
    const tabs = {
      meetings: {
        kind: 'list' as const,
        entity: meeting,
        list: { columns: ['title'] },
        where: ({ id }: { id: string }) => ({ attendee: id }),
      },
      notes: ({ name }: { name: string }) => `Notes of ${name}`,
    };
    const kit = kitOf();
    const options = { ...personPage, page: { ...plain, tabs } };
    const model = await opened(kit, { ...options, tab: 'meetings' });

    expect(pageOf(model).tabs.map((tab) => tab.label)).toEqual(['Overview', 'Meetings', 'Notes']);
    expect(pageOf(model).content).toMatchObject({ list: { where: { attendee: 'p1' }, columns: ['title'] } });

    model.update(kit, { ...options, tab: 'notes' });
    expect(pageOf(model).content).toEqual({ kind: 'own', content: 'Notes of Ada' });

    model.update(kit, { ...options, tab: 'nothing' });
    expect(pageOf(model).tab).toBe('overview');
  });

  it('are opened by their path, the overview by the record\'s', async () => {
    const model = await opened(kitOf(), personPage);

    model.openTab('meetings');
    expect(router.state().path).toBe('/people/p1/meetings');

    model.openTab('overview');
    expect(router.state().path).toBe('/people/p1');
  });
});
