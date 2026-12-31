import { act, cleanup, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { agendaItem, BoardId, domain, MeetingId, meeting } from '../../../../../domain-spec/src/test/board-manager.js';
import { anna, ben } from '../../../../../domain-spec/src/test/engine/board-manager-engine.js';
import { EntityTable, useData } from '../main/index.js';
import type { ColumnSpec } from '../main/table/columns.js';
import { columnsOf, needsOf } from '../main/table/columns.js';
import { whereOf } from '../main/table/filters.js';
import { GROUP_KEY, moveOf } from '../main/table/ordered.js';
import { click, inDialogs, renderView, tableOf } from './view.js';

const { entities } = domain;
const m1 = MeetingId.of('m1');

type AppData = ReturnType<typeof renderView>['data'];

afterEach(cleanup);

const textOf = (container: HTMLElement) => tableOf(container)?.shadowRoot?.textContent ?? '';

const AgendaTable = () => (
  <EntityTable
    entity={entities.agendaItem}
    columns={{ title: 'Title', 'presenter.name': 'Presenter', duration: 'Duration' }}
    where={{ meeting: m1 }}
    group={{ by: 'section', show: 'title', sum: 'duration' }}
    numbered
    removable
  />
);

describe('EntityTable', () => {
  it('shows the records with fields of related ones, as the server sorts them', async () => {
    const { container } = renderView(
      <EntityTable
        entity={entities.meeting}
        columns={{
          title: 'Title',
          'board.name': 'Board',
          status: { label: 'Status', labels: { planned: 'Planned', held: 'Held', cancelled: 'Cancelled' } },
        }}
        sort="title"
      />,
    );

    await waitFor(() => expect(textOf(container)).toContain('Works council'));

    const text = textOf(container);

    expect(['Audit', 'Budget', 'Review', 'Staff', 'Strategy'].map((each) => text.indexOf(each)))
      .toEqual(
        ['Audit', 'Budget', 'Review', 'Staff', 'Strategy'].map((each) => text.indexOf(each)).toSorted((a, b) => a - b),
      );
    expect(text).toContain('Cancelled');
  });

  it('has "New" only where the user may create one', async () => {
    const table = <EntityTable entity={entities.organization} columns={{ name: 'Name' }} onNew={() => {}} />;
    const { container } = renderView(table);

    await waitFor(() => expect(textOf(container)).toContain('New'));
    cleanup();

    const others = renderView(table, anna);

    await waitFor(() => expect(textOf(others.container)).toContain('Acme'));
    expect(textOf(others.container)).not.toContain('New');
  });

  it('loads again after a change, and with other conditions', async () => {
    let change = async () => {};

    const View = ({ board }: { board: 'b1' | 'b2' }) => {
      const data = useData<AppData>();

      change = async () => {
        await data.update(meeting, m1, { title: 'Budget 2027' });
      };

      return (
        <EntityTable
          entity={entities.meeting}
          columns={{ title: 'Title' }}
          where={{ board: BoardId.of(board) }}
        />
      );
    };
    const { container, show } = renderView(<View board="b1" />);

    await waitFor(() => expect(textOf(container)).toContain('Budget'));
    await act(() => change());
    await waitFor(() => expect(textOf(container)).toContain('Budget 2027'));

    show(<View board="b2" />);
    await waitFor(() => expect(textOf(container)).toContain('Audit'));
    expect(textOf(container)).not.toContain('Budget');
  });

  it('has the records of one parent in their groups, numbered, with the sums', async () => {
    const { container } = renderView(<AgendaTable />);

    await waitFor(() => expect(textOf(container)).toContain('Numbers'));

    const headings = [...container.querySelectorAll('*')].flatMap((each) =>
      (each as { parts?: readonly { text: string }[] }).parts?.map(({ text }) => text).join('') ?? []
    );

    expect(headings).toEqual(expect.arrayContaining(['1. Finance 30 min', '2. People 0 min', '3. Other 15 min']));
    expect(textOf(container)).toContain('1.1Numbers');
    expect(textOf(container)).toContain('3.2Any other business');
  });

  it('asks with the app\'s question for the records the user may delete', async () => {
    const question = vi.fn((meetings: readonly { title: string }[]) =>
      `Delete ${meetings.map(({ title }) => title).join(', ')}?`
    );
    // Anna chairs the board of "Budget", and is a member of that of "Audit".
    const { container, data } = renderView(
      <EntityTable entity={entities.meeting} columns={{ title: 'Title' }} removable={{ question }} />,
      anna,
    );
    const inTable = (selector: string) => [
      ...tableOf(container)?.shadowRoot?.querySelectorAll<HTMLElement>(selector) ?? [],
    ];

    await waitFor(() => expect(textOf(container)).toContain('Budget'));

    for (const name of ['Audit', 'Budget']) {
      const cell = inTable('[role="cell"]').find((each) => each.textContent === name);

      await act(async () =>
        cell?.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, ctrlKey: true }))
      );
    }

    await click(inTable('*').find((each) => each.localName.includes('-button-') && each.textContent === 'Delete'));
    await waitFor(() => expect(inDialogs().some((each) => each.textContent === 'Delete Budget?')).toBe(true));
    expect(question).toHaveBeenCalledOnce();

    await click(inDialogs().find((each) => each.localName.includes('-button-') && each.textContent === 'Delete'));
    await waitFor(async () => expect(await data.get(meeting, m1)).toBeUndefined());
    expect(await data.get(meeting, MeetingId.of('m4'))).toBeDefined();
  });

  it('has handles and boxes only where the user may move or delete a row', async () => {
    const handles = (container: HTMLElement) =>
      tableOf(container)?.shadowRoot?.querySelectorAll('.data-table__drag-handle').length;
    const boxes = (container: HTMLElement) =>
      [...tableOf(container)?.shadowRoot?.querySelectorAll('*') ?? []]
        .filter(({ localName }) => localName.includes('-checkbox-')).length;
    const own = renderView(<AgendaTable />, anna);

    await waitFor(() => expect(textOf(own.container)).toContain('Numbers'));
    expect(handles(own.container)).toBeGreaterThan(0);
    expect(boxes(own.container)).toBeGreaterThan(0);
    cleanup();

    const others = renderView(<AgendaTable />, ben);

    await waitFor(() => expect(textOf(others.container)).toContain('Numbers'));
    expect(handles(others.container)).toBe(0);
    expect(boxes(others.container)).toBe(0);
  });

  it('refuses columns without a value of their own, and groups without a parent', () => {
    expect(() => columnsOf(domain, entities.meeting, { board: 'Board' })).toThrow('name a field of it');
    expect(() => columnsOf(domain, entities.meeting, { nope: 'Nope' })).toThrow('has no field');

    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() =>
      renderView(
        <EntityTable entity={entities.agendaItem} columns={{}} group={{ by: 'section', show: 'title' }} />,
      )
    ).toThrow('all records of one parent');
    logged.mockRestore();
  });
});

describe('the filters', () => {
  const specs = (views: Parameters<typeof columnsOf>[2]): readonly ColumnSpec[] =>
    columnsOf(domain, entities.meeting, views);

  it('are conditions by the fields\' types', () => {
    const columns = specs({ title: 'T', start: 'S', 'board.name': 'B', status: 'X', duration: 'D' });

    expect(whereOf(columns, {
      title: { text: 'bud', match: 'contains' },
      'board.name': ['b1'],
      status: ['held'],
      duration: { from: 10, to: null },
      start: { from: '2027-01-01', to: '2027-01-31' },
    })).toEqual({
      title: { contains: 'bud' },
      board: { in: ['b1'] },
      status: { in: ['held'] },
      duration: { min: 10 },
      start: {
        min: Temporal.PlainDateTime.from('2027-01-01T00:00'),
        max: Temporal.PlainDateTime.from('2027-01-31T23:59:59.999'),
      },
    });
  });

  it('of one relation name the records that fit both', () => {
    const columns = specs({ 'board.name': 'B', 'board.description': 'D' });

    expect(whereOf(columns, { 'board.name': ['b1', 'b2'], 'board.description': ['b2', 'b3'] }))
      .toEqual({ board: { in: ['b2'] } });
  });

  it('and the columns say what a query brings along', () => {
    const columns = specs({ 'board.name': { label: 'B', include: { board: ['chair'] } }, title: 'T' });

    expect(needsOf(columns, { board: ['members'] })).toEqual({ board: ['chair', 'members', 'name'] });
  });
});

describe('a row that is dragged', () => {
  const row = (id: string, group = '') =>
    ({ id, [GROUP_KEY]: group, related: {}, hidden: [], can: { update: true, remove: true } }) as never;

  it('goes beside a neighbor of its group, or into another one', () => {
    const move = (to: object) => moveOf(to as never, 'section');

    expect(move({ row: row('i1', 's1'), group: 's1', after: row('i2', 's1') })).toEqual({ place: { after: 'i2' } });
    expect(move({ row: row('i1', 's1'), group: 's2', after: row('i2', 's1'), before: row('i3', 's2') }))
      .toEqual({ place: { before: 'i3' }, changes: { section: 's2' } });
    expect(move({ row: row('i1', 's1'), group: 's2' })).toEqual({ changes: { section: 's2' } });
    expect(move({ row: row('i1', 's1'), group: '' })).toEqual({ changes: { section: undefined } });
  });

  it('is moved by the server, also with the keyboard', async () => {
    const { container, data } = renderView(<AgendaTable />);

    await waitFor(() => expect(textOf(container)).toContain('Numbers'));

    const order = async () =>
      (await data.find(agendaItem, { where: { meeting: m1 } })).records.map(({ title }) => title);
    const before = await order();
    const handles = [
      ...tableOf(container)?.shadowRoot?.querySelectorAll<HTMLElement>('.data-table__drag-handle') ?? [],
    ];

    // "Any other business", the last one, goes before "Opening".
    await act(async () =>
      handles.at(-1)?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowUp', altKey: true, bubbles: true, composed: true }),
      )
    );

    await waitFor(async () => expect(await order()).not.toEqual(before));
    await waitFor(() => expect(textOf(container)).toContain('3.1Any other business'));
  });
});

it('has mistakes in the columns as type errors', () => {
  const tables = [
    // @ts-expect-error No such field.
    <EntityTable key="1" entity={entities.meeting} columns={{ tittle: 'Title' }} />,
    // @ts-expect-error No such field of a board.
    <EntityTable key="2" entity={entities.meeting} columns={{ 'board.title': 'Board' }} />,
    // @ts-expect-error A relation is an id.
    <EntityTable key="3" entity={entities.meeting} columns={{ board: 'Board' }} />,
    // @ts-expect-error A whole group.
    <EntityTable key="4" entity={entities.organization} columns={{ address: 'Address' }} />,
    // @ts-expect-error A choice without the names of its values.
    <EntityTable key="5" entity={entities.membership} columns={{ role: 'Role' }} />,
    // @ts-expect-error No field of a section.
    <EntityTable key="6" entity={entities.agendaItem} columns={{}} group={{ by: 'section', show: 'name' }} />,
    <EntityTable
      key="7"
      entity={entities.agendaItem}
      columns={{}}
      // @ts-expect-error No number.
      group={{ by: 'section', show: 'title', sum: 'title' }}
    />,
    <EntityTable
      key="8"
      entity={entities.meeting}
      columns={{
        'board.name': {
          label: 'Board',
          include: { board: ['members'] },
          render: (each) => each.related.board?.members,
        },
      }}
      onOpen={(each) => each.title.length}
    />,
  ];

  expect(tables).toHaveLength(8);
});
