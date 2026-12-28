import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { DataTable, useDataTableController } from 'picoui/react';

import type { DataProvider } from '../../../main/index.js';
import { belongsTo, defineDomain, entity, inMemoryProvider, seed, text } from '../../../main/index.js';
import type { RecordTabProps } from '../../../main/react/index.js';
import {
  AppRoot,
  AppRouter,
  defineApp,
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
});
