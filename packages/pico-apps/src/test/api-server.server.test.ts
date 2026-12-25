import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { AppServer } from 'app-api/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiServer } from '../server/api-server.js';
import { appServers } from '../server/app-servers.js';

const broken: AppServer = {
  setUp: () => {},
  fetch: () => {
    throw new Error('broken');
  },
};

// Says whether the user may publish in it.
const board: AppServer = {
  setUp: () => {},
  fetch: (_request, { user }) => Response.json(user.may('publish')),
};

let dataFolder: string;
let api: ApiServer;

beforeEach(async () => {
  dataFolder = mkdtempSync(join(tmpdir(), 'pico-apps-'));
  api = new ApiServer({ dataFolder, apps: { ...appServers, broken, board }, isSecure: true });
  await api.accounts.saveUser('ada', 'Ada Lovelace', 'engine');
});

afterEach(() => {
  api.close();
  rmSync(dataFolder, { recursive: true });
  vi.useRealTimers();
  vi.restoreAllMocks();
});

type Options = {
  method?: string;
  cookie?: string;
  body?: unknown;
  headers?: Record<string, string>;
};

const send = (path: string, { method = 'GET', cookie, body, headers = {} }: Options = {}) =>
  api.fetch(
    new Request(`https://apps.example/api/${path}`, {
      method,
      headers: { Host: 'apps.example', ...(cookie === undefined ? {} : { Cookie: cookie }), ...headers },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  );

const signIn = (login: string, password: string, headers?: Record<string, string>) =>
  send('session', { method: 'POST', body: { login, password }, ...(headers === undefined ? {} : { headers }) });

// Gives users the permission to write notes, by a group; its id.
function allowNotes(...logins: readonly string[]): string {
  const { directory } = api.accounts;

  // The directory changes nothing without an administrator.
  api.accounts.makeAdministrator('ada');

  const members = directory.listUsers().filter(({ login }) => logins.includes(login)).map(({ id }) => id);

  return directory.createGroup({ name: 'Writers', members, permissions: ['notes/create'] });
}

const cookieOf = (response: Response) => response.headers.get('Set-Cookie')!.split(';')[0]!;

describe('The session', () => {
  it('starts with the right password', async () => {
    const response = await signIn('Ada', 'engine');
    const cookie = response.headers.get('Set-Cookie')!;

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ user: { name: 'Ada Lovelace' }, settings: null });
    expect(cookie).toMatch(/; HttpOnly; SameSite=Lax; Secure$/);
    expect(await (await send('session', { cookie: cookieOf(response) })).json())
      .toMatchObject({ user: { name: 'Ada Lovelace' } });
  });

  it.each([['a wrong password', 'ada', 'Engine'], ['an unknown user', 'bob', 'engine']])(
    'does not start with %s',
    async (_what, login, password) => {
      const response = await signIn(login, password);

      expect(response.status).toBe(401);
      expect(response.headers.has('Set-Cookie')).toBe(false);
    },
  );

  it('is nobody\'s without a cookie, or with one made up', async () => {
    expect(await (await send('session')).json()).toBeNull();
    expect(await (await send('session', { cookie: 'pico-apps-session=guess' })).json()).toBeNull();
    expect((await send('notes')).status).toBe(401);
  });

  it('ends on the server too when the user signs out', async () => {
    const cookie = cookieOf(await signIn('ada', 'engine'));

    expect((await send('session', { method: 'DELETE', cookie })).status).toBe(204);
    expect((await send('notes', { cookie })).status).toBe(401);
  });

  it('is not another user\'s, whose page is still open in a tab', async () => {
    const response = await signIn('ada', 'engine');
    const { user } = await response.json() as { user: { id: string } };
    const cookie = cookieOf(response);

    expect((await send('notes', { cookie, headers: { 'Pico-Apps-User': 'bob' } })).status).toBe(401);
    expect((await send('notes', { cookie, headers: { 'Pico-Apps-User': user.id } })).status).toBe(200);
  });

  it('ends after thirty days, and with a new password', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });

    const cookie = cookieOf(await signIn('ada', 'engine'));

    vi.advanceTimersByTime(29 * 24 * 60 * 60 * 1000);
    expect((await send('notes', { cookie })).status).toBe(200);
    vi.advanceTimersByTime(2 * 24 * 60 * 60 * 1000);
    expect((await send('notes', { cookie })).status).toBe(401);

    const next = cookieOf(await signIn('ada', 'engine'));

    await api.accounts.saveUser('ada', 'Ada Lovelace', 'loom');
    expect((await send('notes', { cookie: next })).status).toBe(401);
  });

  it('keeps neither the password nor the token readable', async () => {
    const token = cookieOf(await signIn('ada', 'engine')).split('=')[1]!;

    api.close();

    const content = readFileSync(join(dataFolder, 'shell.db'), 'latin1');

    expect(content).toContain('Ada Lovelace');
    expect(content).not.toContain('engine');
    expect(content).not.toContain(token);
    api = new ApiServer({ dataFolder, apps: appServers, isSecure: true });
  });

  it('takes no password after ten wrong ones, for a quarter of an hour', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });

    // At once, as a guesser would.
    const statuses = await Promise.all(Array.from({ length: 12 }, () => signIn('ada', 'wrong').then((r) => r.status)));

    expect(statuses.filter((status) => status === 429)).toHaveLength(2);
    expect((await signIn('ADA', 'engine')).status).toBe(429);
    vi.advanceTimersByTime(16 * 60 * 1000);
    expect((await signIn('ada', 'engine')).status).toBe(200);
  });
});

describe('A request that changes something', () => {
  it.each([
    [{ 'Sec-Fetch-Site': 'cross-site' }, 403],
    [{ 'Sec-Fetch-Site': 'same-site' }, 403],
    [{ Origin: 'https://evil.example' }, 403],
    [{ Origin: 'null' }, 403],
    [{ 'Sec-Fetch-Site': 'same-origin' }, 200],
    [{ Origin: 'https://apps.example' }, 200],
  ])('with %o is answered with %i', async (headers, status) => {
    expect((await signIn('ada', 'engine', headers as Record<string, string>)).status).toBe(status);
  });
});

describe('The settings', () => {
  it('are the user\'s, for the next session too', async () => {
    const cookie = cookieOf(await signIn('ada', 'engine'));

    expect((await send('settings', { method: 'PUT', cookie, body: { accent: 'teal' } })).status).toBe(204);
    expect(await (await signIn('ada', 'engine')).json()).toMatchObject({ settings: { accent: 'teal' } });
  });

  it('are no place for anything large', async () => {
    const cookie = cookieOf(await signIn('ada', 'engine'));

    expect((await send('settings', { method: 'PUT', cookie, body: { a: 'x'.repeat(3000) } })).status).toBe(400);
  });
});

describe('The settings of an app', () => {
  const save = (cookie: string, app: string, body: object) =>
    send(`settings/${app}`, { method: 'PATCH', cookie, body });

  const load = async (cookie: string, app: string) => await (await send(`settings/${app}`, { cookie })).json();

  it('are kept per user and app, and only the given keys change', async () => {
    await api.accounts.saveUser('bob', 'Bob', 'builder');

    const ada = cookieOf(await signIn('ada', 'engine'));
    const bob = cookieOf(await signIn('bob', 'builder'));

    expect(await load(ada, 'clock')).toEqual({});
    expect((await save(ada, 'clock', { seconds: true, cities: ['Rome'] })).status).toBe(204);
    await save(ada, 'clock', { cities: [] });

    expect(await load(ada, 'clock')).toEqual({ seconds: true, cities: [] });
    expect(await load(ada, 'other')).toEqual({});
    expect(await load(bob, 'clock')).toEqual({});
  });

  it('have a limit in all, and need a user and an app\'s id', async () => {
    const cookie = cookieOf(await signIn('ada', 'engine'));

    await save(cookie, 'clock', { a: 'x'.repeat(15_000) });
    expect((await save(cookie, 'clock', { b: 'x'.repeat(15_000) })).status).toBe(413);
    expect((await send('settings/clock')).status).toBe(401);
    expect((await send('settings/a/b', { cookie })).status).toBe(404);
  });
});

describe('The administration', () => {
  type Listed = { id: string; name: string; login: string; members: string[]; groups: string[]; isLocked: boolean };

  const list = async (cookie: string, kind: 'users' | 'groups') =>
    await (await send(`administration/${kind}`, { cookie })).json() as readonly Listed[];

  const idOf = async (cookie: string, login: string) =>
    (await list(cookie, 'users')).find((user) => user.login === login)!.id;

  const change = (cookie: string, path: string, method: string, body?: unknown) =>
    send(`administration/${path}`, { method, cookie, body });

  const failureOf = async (response: Response) => [response.status, (await response.json() as { error: string }).error];

  const grace = { login: 'grace', name: 'Grace Hopper', password: 'compiler' };

  let ada: string;

  beforeEach(async () => {
    api.accounts.makeAdministrator('ada');
    ada = cookieOf(await signIn('ada', 'engine'));
  });

  it('is only for administrators', async () => {
    await api.accounts.saveUser('bob', 'Bob', 'builder');

    const response = await signIn('bob', 'builder');
    const bob = cookieOf(response);

    expect(await response.json()).toMatchObject({ isAdministrator: false });
    expect(await (await send('session', { cookie: ada })).json()).toMatchObject({ isAdministrator: true });
    expect((await send('administration/users')).status).toBe(401);
    expect((await send('administration/users', { cookie: bob })).status).toBe(403);
    expect((await change(bob, `users/${await idOf(ada, 'bob')}`, 'PATCH', { groups: ['administrators'] })).status)
      .toBe(403);
  });

  it('makes a user with groups, who may sign in, and never tells a password', async () => {
    const { id: office } = await (await change(ada, 'groups', 'POST', { name: 'Office' })).json() as Listed;

    expect((await change(ada, 'users', 'POST', { ...grace, groups: [office, 'gone'] })).status).toBe(201);
    expect((await signIn('grace', 'compiler')).status).toBe(200);

    const users = await list(ada, 'users');

    expect(users.map(({ name }) => name)).toEqual(['Ada Lovelace', 'Grace Hopper']);
    expect(users[1]).toMatchObject({ login: 'grace', groups: [office], isLocked: false });
    expect(JSON.stringify(users)).not.toMatch(/password/i);
    expect((await list(ada, 'groups')).map(({ name, members }) => [name, members.length]))
      .toEqual([['Administrators', 1], ['Office', 1]]);
  });

  it('refuses what is taken, missing or too short, and changes nothing then', async () => {
    await change(ada, 'groups', 'POST', { name: 'Office' });

    expect(await failureOf(await change(ada, 'users', 'POST', { ...grace, login: 'ADA' }))).toEqual([
      409,
      'login-taken',
    ]);
    expect(await failureOf(await change(ada, 'users', 'POST', { ...grace, password: 'short' })))
      .toEqual([400, 'short-password']);
    expect(await failureOf(await change(ada, 'users', 'POST', { ...grace, login: 'a b' }))).toEqual([400, 'invalid']);
    expect(await failureOf(await change(ada, 'users', 'POST', { login: 'grace' }))).toEqual([400, 'invalid']);
    expect(await failureOf(await change(ada, 'groups', 'POST', { name: ' office ' }))).toEqual([409, 'name-taken']);
    expect(await list(ada, 'users')).toHaveLength(1);
    expect(await list(ada, 'groups')).toHaveLength(2);
    expect((await change(ada, 'users/nobody', 'PATCH', {})).status).toBe(404);
    expect((await change(ada, 'other', 'GET')).status).toBe(404);
  });

  it('keeps the email address of a user, which no app gets', async () => {
    const emailOf = async (cookie: string) =>
      (await (await send('session', { cookie })).json() as { email: string }).email;

    await change(ada, 'users', 'POST', { ...grace, email: ' grace@example.com ' });

    const id = await idOf(ada, 'grace');
    const response = await signIn('grace', 'compiler');
    const cookie = cookieOf(response);

    expect(await response.json()).toMatchObject({ user: { id, name: 'Grace Hopper' }, email: 'grace@example.com' });
    expect((await list(ada, 'users')).find((user) => user.id === id)).toMatchObject({ email: 'grace@example.com' });
    expect(await emailOf(ada)).toBe('');

    for (const wrong of ['grace', 'a b@example.com', `${'a'.repeat(250)}@example.com`]) {
      expect(await failureOf(await change(ada, `users/${id}`, 'PATCH', { email: wrong }))).toEqual([400, 'invalid']);
    }

    // Another change leaves it.
    await change(ada, `users/${id}`, 'PATCH', { name: 'Grace' });
    expect(await emailOf(cookie)).toBe('grace@example.com');
    await change(ada, `users/${id}`, 'PATCH', { email: '' });
    expect(await emailOf(cookie)).toBe('');
  });

  it('signs a user out who is locked or gets a new password', async () => {
    await change(ada, 'users', 'POST', grace);

    const id = await idOf(ada, 'grace');
    const first = cookieOf(await signIn('grace', 'compiler'));

    await change(ada, `users/${id}`, 'PATCH', { password: 'nanoseconds' });
    expect((await send('notes', { cookie: first })).status).toBe(401);

    const second = cookieOf(await signIn('grace', 'nanoseconds'));

    await change(ada, `users/${id}`, 'PATCH', { isLocked: true });
    expect((await send('notes', { cookie: second })).status).toBe(401);
    expect((await signIn('grace', 'nanoseconds')).status).toBe(403);
    expect((await signIn('grace', 'wrong')).status).toBe(401);

    await change(ada, `users/${id}`, 'PATCH', { isLocked: false });
    expect((await signIn('grace', 'nanoseconds')).status).toBe(200);
  });

  it('keeps an administrator who may sign in', async () => {
    const id = await idOf(ada, 'ada');
    const refused = [409, 'last-administrator'];

    expect(await failureOf(await change(ada, `users/${id}`, 'PATCH', { isLocked: true }))).toEqual(refused);
    expect(await failureOf(await change(ada, `users/${id}`, 'PATCH', { groups: [] }))).toEqual(refused);
    expect(await failureOf(await change(ada, `users/${id}`, 'DELETE'))).toEqual(refused);
    expect(await failureOf(await change(ada, 'groups/administrators', 'PATCH', { members: [] }))).toEqual(refused);
    expect(await failureOf(await change(ada, 'groups/administrators', 'DELETE'))).toEqual([409, 'built-in']);
    expect(await failureOf(await change(ada, 'groups/administrators', 'PATCH', { name: 'X' }))).toEqual([
      409,
      'built-in',
    ]);
    expect((await send('notes', { cookie: ada })).status).toBe(200);
  });

  it('deletes a user with what the apps have of them', async () => {
    await change(ada, 'users', 'POST', grace);

    const id = await idOf(ada, 'grace');
    const cookie = cookieOf(await signIn('grace', 'compiler'));

    allowNotes('grace');

    const saved = await send('notes/n1', {
      method: 'PUT',
      cookie,
      body: { title: 'A', text: '', createdAt: '2026-12-24T10:00:00.000Z' },
    });

    expect(saved.status).toBe(204);
    expect((await change(ada, `users/${id}`, 'DELETE')).status).toBe(204);
    expect((await signIn('grace', 'compiler')).status).toBe(401);

    api.close();

    const notes = new DatabaseSync(join(dataFolder, 'apps/notes.db'));

    expect(notes.prepare('SELECT count(*) AS count FROM note').get()).toEqual({ count: 0 });
    notes.close();
    api = new ApiServer({ dataFolder, apps: appServers, isSecure: true });
  });

  it('limits an app to groups, for its data and its settings', async () => {
    await change(ada, 'users', 'POST', grace);

    const { id: office } = await (await change(ada, 'groups', 'POST', { name: 'Office' })).json() as Listed;
    const cookie = cookieOf(await signIn('grace', 'compiler'));

    const closedApps = async () =>
      (await (await send('session', { cookie })).json() as { closedApps: string[] }).closedApps;

    expect(await closedApps()).toEqual([]);
    expect((await change(ada, 'apps/notes', 'PUT', { groups: [office, 'administrators'] })).status).toBe(204);
    expect(await (await send('administration/apps', { cookie: ada })).json())
      .toEqual({ notes: expect.arrayContaining([office, 'administrators']) });
    expect(await closedApps()).toEqual(['notes']);
    expect((await send('notes', { cookie })).status).toBe(403);
    expect((await send('settings/notes', { cookie })).status).toBe(403);
    expect((await send('settings/clock', { cookie })).status).toBe(200);
    expect((await send('notes', { cookie: ada })).status).toBe(200);

    await change(ada, `users/${await idOf(ada, 'grace')}`, 'PATCH', { groups: [office] });
    expect(await closedApps()).toEqual([]);
    expect((await send('notes', { cookie })).status).toBe(200);

    await change(ada, 'apps/notes', 'PUT', { groups: [] });
    expect(await (await send('administration/apps', { cookie: ada })).json()).toEqual({});
  });

  it('gives groups the permissions of the apps', async () => {
    await change(ada, 'users', 'POST', grace);

    const id = await idOf(ada, 'grace');
    const cookie = cookieOf(await signIn('grace', 'compiler'));
    const mayPublish = async (who: string) => await (await send('board', { cookie: who })).json();

    const permissionsOf = async (who: string) =>
      (await (await send('session', { cookie: who })).json() as { permissions: string[] }).permissions;

    const { id: office } = await (await change(ada, 'groups', 'POST', {
      name: 'Office',
      members: [id],
      permissions: ['board/publish', 'other/print'],
    })).json() as Listed;

    // Read anew with each request; nobody else has them, also no administrator.
    expect(await mayPublish(cookie)).toBe(true);
    expect(await permissionsOf(cookie)).toEqual(['board/publish', 'other/print']);
    expect(await mayPublish(ada)).toBe(false);
    expect(await permissionsOf(ada)).toEqual([]);

    // Left out, they stay; the same one of another app is not enough.
    await change(ada, `groups/${office}`, 'PATCH', { description: 'Berlin' });
    expect(await mayPublish(cookie)).toBe(true);
    await change(ada, `groups/${office}`, 'PATCH', { permissions: ['other/publish'] });
    expect(await mayPublish(cookie)).toBe(false);

    // By one of several groups; also by the administrators', if it is given to them.
    await change(ada, 'groups/administrators', 'PATCH', { permissions: ['board/publish'] });
    expect(await mayPublish(ada)).toBe(true);
    await change(ada, `users/${id}`, 'PATCH', { groups: [office, 'administrators'] });
    expect(await mayPublish(cookie)).toBe(true);
    await change(ada, `users/${id}`, 'PATCH', { groups: [office] });
    expect(await mayPublish(cookie)).toBe(false);

    for (const wrong of ['publish', 'board/', 'board/a/b', 'Board/publish', 1]) {
      expect(await failureOf(await change(ada, `groups/${office}`, 'PATCH', { permissions: [wrong] })))
        .toEqual([400, 'invalid']);
    }

    await change(ada, `groups/${office}`, 'DELETE');
    expect(await permissionsOf(cookie)).toEqual([]);
  });

  it('never opens a limited app to everybody by the way', async () => {
    const { id: office } = await (await change(ada, 'groups', 'POST', { name: 'Office' })).json() as Listed;

    await change(ada, 'apps/notes', 'PUT', { groups: [office] });

    // Also not to an administrator who is not in the group.
    expect((await send('notes', { cookie: ada })).status).toBe(403);
    expect(await failureOf(await change(ada, `groups/${office}`, 'DELETE'))).toEqual([409, 'only-group-of-app']);
    expect(await failureOf(await change(ada, 'apps/notes', 'PUT', { groups: ['gone'] }))).toEqual([
      409,
      'unknown-group',
    ]);
    expect(await failureOf(await change(ada, 'apps/notes', 'PUT', {}))).toEqual([400, 'invalid']);
    expect(await failureOf(await change(ada, 'apps/settings', 'PUT', { groups: [office] }))).toEqual([400, 'invalid']);
    expect((await send('notes', { cookie: ada })).status).toBe(403);

    await change(ada, 'apps/notes', 'PUT', { groups: [office, 'administrators'] });
    expect((await change(ada, `groups/${office}`, 'DELETE')).status).toBe(204);
    expect(await (await send('administration/apps', { cookie: ada })).json()).toEqual({ notes: ['administrators'] });
  });

  it('takes over a database from before it had groups', async () => {
    api.close();

    const file = join(dataFolder, 'shell.db');
    const database = new DatabaseSync(file);

    database.exec(`
      DROP TABLE group_permission;
      DROP TABLE app_group;
      DROP TABLE group_member;
      DROP TABLE user_group;
      ALTER TABLE user DROP COLUMN is_locked;
      ALTER TABLE user DROP COLUMN last_sign_in_at;
      ALTER TABLE user DROP COLUMN email;
      PRAGMA user_version = 0;
    `);
    database.close();
    api = new ApiServer({ dataFolder, apps: appServers, isSecure: true });

    expect(await (await signIn('ada', 'engine')).json()).toMatchObject({ isAdministrator: false });
    api.accounts.makeAdministrator('ada');
    expect(await (await signIn('ada', 'engine')).json()).toMatchObject({ isAdministrator: true });
  });
});

describe('An app\'s part', () => {
  const note = { title: 'Groceries', text: 'Milk', createdAt: '2026-12-24T10:00:00.000Z' };

  it('has the notes of each user apart', async () => {
    await api.accounts.saveUser('bob', 'Bob', 'builder');
    allowNotes('ada', 'bob');

    const ada = cookieOf(await signIn('ada', 'engine'));
    const bob = cookieOf(await signIn('bob', 'builder'));

    await send('notes/n1', { method: 'PUT', cookie: ada, body: note });
    expect(await (await send('notes', { cookie: ada })).json()).toEqual([{ id: 'n1', ...note }]);
    expect(await (await send('notes', { cookie: bob })).json()).toEqual([]);

    // The same id of another user is another note.
    await send('notes/n1', { method: 'DELETE', cookie: bob });
    await send('notes/n1', { method: 'PUT', cookie: ada, body: { ...note, text: 'Bread' } });
    expect(await (await send('notes', { cookie: ada })).json()).toEqual([{ id: 'n1', ...note, text: 'Bread' }]);

    await send('notes/n1', { method: 'DELETE', cookie: ada });
    expect(await (await send('notes', { cookie: ada })).json()).toEqual([]);
  });

  it('lets only those write notes who may', async () => {
    const cookie = cookieOf(await signIn('ada', 'engine'));
    const writers = allowNotes('ada');

    expect((await send('notes/n1', { method: 'PUT', cookie, body: note })).status).toBe(204);
    api.accounts.directory.updateGroup(writers, { permissions: [] });
    expect((await send('notes/n1', { method: 'PUT', cookie, body: note })).status).toBe(403);
    expect((await send('notes/n1', { method: 'DELETE', cookie })).status).toBe(403);
    expect(await (await send('notes', { cookie })).json()).toEqual([{ id: 'n1', ...note }]);
  });

  it('takes only a note', async () => {
    allowNotes('ada');

    const cookie = cookieOf(await signIn('ada', 'engine'));

    expect((await send('notes/n1', { method: 'PUT', cookie, body: { title: 1 } })).status).toBe(400);
    expect((await send('notes/n1/x', { cookie })).status).toBe(404);
  });

  it('that throws is a 500, and an unknown one a 404', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const cookie = cookieOf(await signIn('ada', 'engine'));

    expect((await send('broken', { cookie })).status).toBe(500);
    expect((await send('constructor', { cookie })).status).toBe(404);
  });
});
