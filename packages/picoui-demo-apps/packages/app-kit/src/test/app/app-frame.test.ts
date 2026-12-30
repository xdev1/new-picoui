import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { board, domain, organization, person } from '../../../../domain-spec/src/test/model.js';
import type { AppFrameModel, AppFrameState } from '../../main/app/app-frame.js';
import { createAppFrame } from '../../main/app/app-frame.js';
import { pathOf } from '../../main/app/modules.js';
import { createDefinitions } from '../../main/dsl/app.js';
import type { HashRouter } from '../../main/router/hash-router.js';
import { createHashRouter } from '../../main/router/hash-router.js';
import { viewKitOf } from '../view-kit.js';

// The frame without React: its components are objects.

const { defineApp, entityModule, page } = createDefinitions<string>((value) => 'setup' in value);

const component = (name: string) => ({ setup: () => name });
const [Home, Settings, Users, Boards] = ['home', 'settings', 'users', 'boards'].map(component) as [
  object,
  object,
  object,
  object,
];

const app = defineApp({
  domain,
  title: 'Boards',
  home: page(Home, { icon: 'url(home)' }),
  modules: {
    organizations: entityModule(organization, { icon: 'url(o)', list: ['name'] }),
    people: person,
    boards: entityModule(board, { list: Boards }),
    settings: page(Settings, { pages: { users: Users } }),
  },
});

let router: HashRouter;
let end: () => void;
let told: ReturnType<typeof vi.fn<() => void>>;

beforeEach(() => {
  localStorage.clear();
  history.pushState(null, '', '/');
  router = createHashRouter();
  end = () => {};
  told = vi.fn<() => void>();
});

afterEach(() => {
  end();
  router.destroy();
});

function opened(): AppFrameModel<string> {
  const frame = createAppFrame(viewKitOf(router), app);

  end = frame.subscribe(told);

  return frame;
}

function at(frame: AppFrameModel<string>, path: string): AppFrameState<string> {
  router.navigate(path);

  return frame.state();
}

const labelsOf = ({ crumbs }: AppFrameState<string>) => crumbs.map(({ label }) => label);

describe('an app\'s frame', () => {
  it('has the start page and the modules, with their labels, icons and paths', () => {
    const { modules, active, crumbs } = opened().state();

    expect(modules).toEqual([
      { id: '/', label: 'Overview', href: '/', icon: 'url(home)' },
      { id: 'organizations', label: 'Organizations', href: '/organizations', icon: 'url(o)' },
      { id: 'people', label: 'Persons', href: '/people' },
      { id: 'boards', label: 'Boards', href: '/boards' },
      { id: 'settings', label: 'Settings', href: '/settings' },
    ]);
    expect(active).toBe('/');
    expect(crumbs).toEqual([]);
  });

  it('gives the page a path leads to', () => {
    const frame = opened();
    const pageAt = (path: string) => at(frame, path).page;

    expect(pageAt('/')).toEqual({ kind: 'own', component: Home });
    expect(pageAt('/organizations')).toMatchObject({
      kind: 'list',
      key: 'organizations',
      list: { entity: organization, columns: ['name'], title: 'Organizations', name: 'organizations' },
    });
    expect(pageAt('/organizations/o1/people')).toMatchObject({
      kind: 'record',
      key: 'organizations/o1',
      record: { module: 'organizations', entity: organization, id: 'o1', tab: 'people' },
    });
    expect(pageAt('/boards')).toEqual({ kind: 'own', component: Boards });
    expect(pageAt('/settings')).toEqual({ kind: 'own', component: Settings });
    expect(pageAt('/settings/users')).toEqual({ kind: 'own', component: Users });

    for (const path of ['/nothing', '/toString', '/settings/nothing', '/settings/users/more', '/people/p1/a/b']) {
      expect(pageAt(path), path).toEqual({ kind: 'not-found' });
    }
  });

  it('names a record in the crumbs once it is loaded', async () => {
    const frame = opened();
    const loading = at(frame, '/organizations/o1');

    expect(loading.active).toBe('organizations');
    expect(labelsOf(loading)).toEqual(['Organizations', '…']);

    await vi.waitFor(() => expect(labelsOf(frame.state())).toEqual(['Organizations', 'Acme']));
    expect(frame.state().page).toBe(loading.page);

    expect(labelsOf(at(frame, '/people/p1'))).toEqual(['Persons', '…']);
    await vi.waitFor(() => expect(labelsOf(frame.state())).toEqual(['Persons', 'Ada']));
    expect(labelsOf(at(frame, '/settings/users'))).toEqual(['Settings', 'Users']);
  });

  it('tells of a change, and is the same object without one', () => {
    const frame = opened();
    const before = frame.state();

    expect(frame.state()).toBe(before);
    router.navigate('/people');
    expect(told).toHaveBeenCalled();

    const after = frame.state();

    expect(after).not.toBe(before);
    expect(after.modules).toBe(before.modules);
    expect(after.canBack).toBe(true);
  });

  it('keeps where the user wants the modules', () => {
    const frame = opened();
    const [section] = frame.state().settings.items;

    expect(frame.state().nav).toBe('rail');

    if (section === undefined || !('items' in section)) {
      throw new Error('No section.');
    }

    const [tabs] = section.items;

    (tabs as { onSelect(): void }).onSelect();
    expect(told).toHaveBeenCalledOnce();
    expect(frame.state().nav).toBe('tabs');
    expect(createAppFrame(viewKitOf(router), app).state().nav).toBe('tabs');
  });

  it('finds the path of an entity, a record and a page of the app\'s own', () => {
    expect(pathOf(app, organization)).toBe('/organizations');
    expect(pathOf(app, organization, 'o1', 'people')).toBe('/organizations/o1/people');
    expect(pathOf(app, Home)).toBe('/');
    expect(pathOf(app, Users)).toBe('/settings/users');
    expect(pathOf(app, component('other'))).toBeUndefined();
  });
});
