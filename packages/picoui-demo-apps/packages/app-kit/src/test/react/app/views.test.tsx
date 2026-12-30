import { act, cleanup, render, waitFor } from '@testing-library/react';
import { action, belongsTo, defineDomain, entity, inMemoryProvider, seed, text } from 'domain-spec';
import { afterEach, describe, expect, it } from 'vitest';

import { TextField } from 'picoui/react';

import type { AppSpec, FormContentProps, RecordTabProps } from '../../../main/index.js';
import {
  AppRoot,
  AppRouter,
  defineApp,
  entityModule,
  page,
  RecordLink,
  related,
  useNavigateTo,
  useRecordFlows,
} from '../../../main/index.js';

const team = entity('team', { fields: { name: text({ required: true }), city: text() }, title: 'name' });

const player = entity('player', {
  fields: { name: text({ required: true }), team: belongsTo(() => team, { required: true }) },
  title: 'name',
});

const domain = defineDomain({ entities: [team, player] });

function SettingsPage() {
  return <RecordLink to={UsersPage}>The users</RecordLink>;
}

function UsersPage() {
  return <RecordLink to={team} id="t1" tab="players">The players</RecordLink>;
}

function TeamGallery() {
  const navigateTo = useNavigateTo();
  const flows = useRecordFlows();

  return (
    <>
      <button type="button" onClick={() => navigateTo(team, 't1', 'players')}>Go</button>
      <button type="button" onClick={() => void flows.create(team)}>Create</button>
    </>
  );
}

function TeamForm({ form }: FormContentProps<(typeof team)['fields']>) {
  return <p>Own form of {form.field.name.name}</p>;
}

const TeamPage = ({ record }: RecordTabProps<typeof team>) => <p>Own page of {record.name}</p>;

const TeamOverview = ({ record }: RecordTabProps<typeof team>) => <p>Own overview of {record.name}</p>;

const kits = defineApp({
  domain,
  title: 'Teams',
  modules: { teams: team, players: player, settings: page(SettingsPage, { pages: { users: UsersPage } }) },
});

const appOf = (teams: Parameters<typeof entityModule<typeof team>>[1]) =>
  defineApp({ domain, title: 'Teams', modules: { teams: entityModule(team, teams), players: player } });

function renderApp(app: AppSpec, hash: string): HTMLElement {
  window.location.hash = hash;

  const data = inMemoryProvider(domain, {
    seed: [
      seed(team, [{ id: 't1', name: 'Reds', city: 'Berlin' }]),
      seed(player, [{ id: 'p1', name: 'Ada', team: 't1' }]),
    ],
  });

  return render(
    <AppRoot app={app} data={data}>
      <AppRouter />
    </AppRoot>,
  ).container;
}

const tabOf = (container: HTMLElement, key: string) =>
  container.querySelector<HTMLElement>(`[role="tab"][value="${key}"]`);

const isSelected = (container: HTMLElement, key: string) =>
  expect(tabOf(container, key)?.getAttribute('aria-selected')).toBe('true');

const buttonOf = (container: HTMLElement, label: string) =>
  [...container.querySelectorAll('button')].find((each) => each.textContent === label);

const click = (element: HTMLElement | null | undefined) => act(async () => element?.click());

afterEach(() => {
  cleanup();
  window.location.hash = '';
});

describe('the paths', () => {
  it('opens a record\'s tab by its path', async () => {
    const container = renderApp(kits, '#/teams/t1/players');

    await waitFor(() => isSelected(container, 'players'));
  });

  it('writes a chosen tab into the path, the overview without one', async () => {
    const container = renderApp(kits, '#/teams/t1');

    await waitFor(() => isSelected(container, 'overview'));

    const tab = tabOf(container, 'players');

    await click(tab);
    await waitFor(() => expect(window.location.hash).toBe('#/teams/t1/players'));
    // The page stays: the same tab, with its focus.
    expect(tabOf(container, 'players')).toBe(tab);

    await click(tabOf(container, 'overview'));
    await waitFor(() => expect(window.location.hash).toBe('#/teams/t1'));
  });

  it('shows the overview for a tab the page does not have', async () => {
    const container = renderApp(kits, '#/teams/t1/lost');

    await waitFor(() => isSelected(container, 'overview'));
  });

  it('shows a page below one of the app\'s own', async () => {
    const container = renderApp(kits, '#/settings/users');

    await waitFor(() => expect(container.textContent).toContain('The players'));
  });

  it('links to a tab and to a page of the app\'s own', async () => {
    const container = renderApp(kits, '#/settings');
    const hrefs = () => [...container.querySelectorAll('*')].map((each) => (each as HTMLAnchorElement).href);

    await waitFor(() => expect(hrefs().some((href) => href?.endsWith('#/settings/users'))).toBe(true));
    cleanup();

    const other = renderApp(kits, '#/settings/users');

    await waitFor(() =>
      expect(
        [...other.querySelectorAll('*')].some((each) =>
          (each as HTMLAnchorElement).href?.endsWith('#/teams/t1/players')
        ),
      ).toBe(true)
    );
  });
});

describe('the places of a description', () => {
  it('shows a component in place of the list, and goes to a tab from it', async () => {
    const container = renderApp(appOf({ list: TeamGallery }), '#/teams');

    await waitFor(() => expect(buttonOf(container, 'Go')).toBeDefined());
    await click(buttonOf(container, 'Go'));
    await waitFor(() => isSelected(container, 'players'));
  });

  it('shows a component in place of a record\'s page', async () => {
    const container = renderApp(appOf({ page: TeamPage }), '#/teams/t1');

    await waitFor(() => expect(container.textContent).toContain('Own page of Reds'));
    expect(tabOf(container, 'overview')).toBeNull();
  });

  it('shows a component in place of the overview, the tabs around it', async () => {
    const container = renderApp(appOf({ page: { fields: TeamOverview } }), '#/teams/t1');

    await waitFor(() => expect(container.textContent).toContain('Own overview of Reds'));
    expect(tabOf(container, 'players')).not.toBeNull();
  });

  it('shows what a field\'s `render` gives, in a column and on the record\'s page', async () => {
    const shout = { field: 'city', render: (record: { city?: string | undefined }) => <b>{record.city}!</b> } as const;
    const app = appOf({ list: ['name', shout], page: [shout] });
    const list = renderApp(app, '#/teams');

    await waitFor(() => expect(list.textContent).toContain('Berlin!'));
    cleanup();

    const record = renderApp(app, '#/teams/t1');

    await waitFor(() => expect(record.textContent).toContain('Berlin!'));
  });

  it('shows a component, and a field\'s `render`, in the form\'s dialog', async () => {
    renderApp(appOf({ list: TeamGallery, form: TeamForm }), '#/teams');
    await waitFor(() => expect(buttonOf(document.body, 'Create')).toBeDefined());
    await click(buttonOf(document.body, 'Create'));
    await waitFor(() => expect(document.body.textContent).toContain('Own form of name'));
    cleanup();

    const form = [{
      field: 'city',
      render: (bind) => <TextField bind={bind} label="Where?" />,
    }] as const satisfies NonNullable<Parameters<typeof appOf>[0]>['form'];

    renderApp(appOf({ list: TeamGallery, form }), '#/teams');
    await waitFor(() => expect(buttonOf(document.body, 'Create')).toBeDefined());
    await click(buttonOf(document.body, 'Create'));
    await waitFor(() =>
      expect([...document.body.querySelectorAll('*')].some((each) => (each as { label?: unknown }).label === 'Where?'))
        .toBe(true)
    );
  });
});

describe('an icon that is an element', () => {
  const Star = ({ name }: { name: string }) => <svg data-icon={name} />;

  it('shows for the app, a module and an action on each row', async () => {
    const praise = action(player, 'praise', { run: () => undefined });
    const app = defineApp({
      domain,
      title: 'Teams',
      icon: <Star name="app" />,
      modules: {
        teams: entityModule(team, {
          icon: <Star name="module" />,
          page: { tabs: { players: related(player, { actions: [{ action: praise, icon: <Star name="action" /> }] }) } },
        }),
        players: player,
      },
    });
    const container = renderApp(app, '#/teams/t1/players');

    await waitFor(() => {
      for (const name of ['app', 'module', 'action']) {
        expect(container.querySelector(`[data-icon="${name}"]`), name).not.toBeNull();
      }
    });
  });
});
