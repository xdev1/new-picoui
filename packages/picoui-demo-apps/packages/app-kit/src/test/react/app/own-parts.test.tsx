import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { DataTable, useDataTableController } from 'picoui/react';

import type { DataProvider } from '../../../main/index.js';
import { belongsTo, defineDomain, entity, inMemoryProvider, seed, text } from '../../../main/index.js';
import type { RecordTabProps } from '../../../main/react/index.js';
import {
  AppRoot,
  AppRouter,
  defineApp,
  EntityList,
  EntityRecord,
  entityModule,
  page,
  related,
  useDataSource,
} from '../../../main/react/index.js';

const team = entity('team', { fields: { name: text({ required: true }) }, title: 'name' });

const player = entity('player', {
  fields: { name: text({ required: true }), team: belongsTo(() => team, { required: true }) },
  title: 'name',
});

const match = entity('match', {
  fields: { name: text({ required: true }), team: belongsTo(() => team, { required: true }) },
  title: 'name',
});

const domain = defineDomain({ entities: [team, player, match] });

// A table of the app's own: rows made of its data.
function HomePage() {
  const source = useDataSource<{ id: string; label: string }>(
    ['shouted'],
    async (data, _query, signal) => {
      const { records, total } = await data.find(player, {}, signal);

      return { rows: records.map(({ id, name }) => ({ id, label: `${name}!` })), total };
    },
    [player],
  );

  const controller = useDataTableController({ source, columns: [{ key: 'label', header: 'Label' }] });

  return <DataTable controller={controller} />;
}

function NotesTab({ record }: RecordTabProps<typeof team>) {
  return <p>Notes of {record.name}</p>;
}

// A list of the kit's in a page of the app's own.
function RosterPage() {
  return (
    <EntityList
      entity={player}
      columns={['name']}
      sort={{ name: 'desc' }}
      filters={['team']}
      where={{ team: 't1' }}
    />
  );
}

// A record of the kit's in a page of the app's own.
function ProfilePage() {
  return <EntityRecord entity={player} id="p1" fields={['name', 'team']} />;
}

const app = defineApp({
  domain,
  title: 'Teams',
  home: page(HomePage),
  modules: {
    teams: entityModule(team, {
      list: { columns: ['name'] },
      page: { tabs: { notes: NotesTab, players: related(player) } },
    }),
    players: entityModule(player, { list: { columns: ['name', 'team'] } }),
    roster: RosterPage,
    profile: ProfilePage,
    matches: entityModule(match, { list: { columns: ['name', 'team'] } }),
  },
});

function renderApp(hash: string): { container: HTMLElement; data: DataProvider } {
  window.location.hash = hash;

  const data = inMemoryProvider(domain, {
    seed: [seed(team, [{ id: 't1', name: 'Reds' }]), seed(player, [{ id: 'p1', name: 'Ada', team: 't1' }])],
  });
  const { container } = render(
    <AppRoot app={app} data={data}>
      <AppRouter />
    </AppRoot>,
  );

  return { container, data };
}

const tables = (container: HTMLElement) =>
  [...container.querySelectorAll('*')].filter((each) => each.localName.startsWith('internal-data-table-'));

describe('an app\'s own parts', () => {
  afterEach(() => {
    cleanup();
    window.location.hash = '';
  });

  it('shows a table of rows made of the app\'s data', async () => {
    const { container } = renderApp('#/');

    await waitFor(() => expect(tables(container)[0]?.shadowRoot?.textContent).toContain('Ada!'));
  });

  it('shows exactly the tabs a record page names, in their order', async () => {
    const { container } = renderApp('#/teams/t1');

    await waitFor(() => expect(container.querySelectorAll('[role="tab"]').length).toBeGreaterThan(0));

    const tabs = [...container.querySelectorAll('[role="tab"]')].map((each) => each.getAttribute('value'));

    // The matches point to a team too, but the page does not name them.
    expect(tabs.slice(-2)).toEqual(['notes', 'players']);
    expect(tabs).not.toContain('matches');
  });

  it('shows an entity\'s list as it is told', async () => {
    const { container } = renderApp('#/roster');

    await waitFor(() => expect(tables(container)[0]?.shadowRoot?.textContent).toContain('Ada'));
  });

  it('shows a record, and edits it in its place', async () => {
    const { container, data } = renderApp('#/profile');
    const buttonOf = (text: string) =>
      [...container.querySelectorAll<HTMLElement>('.app-kit__record-buttons > *')].find((each) =>
        each.textContent?.trim() === text
      );

    await waitFor(() => expect(container.querySelector('.app-kit__record')?.textContent).toContain('Ada'));
    fireEvent.click(buttonOf('Edit')!);

    const form = await waitFor(() => {
      const found = container.querySelector('form.app-kit__record');

      expect(found).not.toBeNull();

      return found as HTMLFormElement;
    });
    const field = [...form.querySelectorAll('*')].find((each) =>
      each.localName.startsWith('internal-text-field-')
    ) as HTMLInputElement;

    // The fields are lined up like the values: no rows.
    expect(form.querySelector('.app-kit__record-form')?.children).toHaveLength(2);
    field.value = 'Grace';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    fireEvent.submit(form);

    await waitFor(() => expect(container.querySelector('form')).toBeNull());
    expect(container.querySelector('.app-kit__record')?.textContent).toContain('Grace');
    expect((await data.get(player, 'p1')).name).toBe('Grace');
  });

  it('checks a list\'s paths and conditions by the entity', () => {
    // @ts-expect-error: no field of the entity.
    const column = <EntityList entity={player} columns={['nam']} />;
    // @ts-expect-error: no field of the entity.
    const filter = <EntityList entity={player} filters={['nam']} />;
    // @ts-expect-error: no field of the entity.
    const sort = <EntityList entity={player} sort="nam" />;
    // @ts-expect-error: a text has no such condition.
    const where = <EntityList entity={player} where={{ name: { min: 1 } }} />;

    // @ts-expect-error: no field of the entity.
    const record = <EntityRecord entity={player} id="p1" fields={['nam']} />;

    // @ts-expect-error: no field of the entity, in a row of a section.
    const row = <EntityRecord entity={player} id="p1" fields={[{ section: 'who', fields: [['name', 'nam']] }]} />;

    expect([column, filter, sort, where, record, row]).toHaveLength(6);
  });
});
