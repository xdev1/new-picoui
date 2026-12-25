import { cpSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import type { Server } from 'node:http';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { ApiServer } from '../server/api-server.js';
import { appServers } from '../server/app-servers.js';
import { answerWith } from '../server/node-http.js';

type Item = { id: string; name: string; folderId: string; parentId: string; readOnly?: true; favorite?: true };
type Person = 'ada' | 'eve' | 'vic' | 'nor';

// The signed-in users and their groups, made once: the passwords take their time.
let preparedFolder: string;
let dataFolder: string;
let api: ApiServer;
let http: Server;
let cookies: Record<Person, string>;
let groups: Record<'editors' | 'viewers', string>;
let marketing: string;

const send = async (person: Person, method: string, path: string, body?: unknown) =>
  api.fetch(
    new Request(`https://apps.example/api/${path}`, {
      method,
      headers: { Host: 'apps.example', Cookie: cookies[person] },
      ...(body === undefined ? {} : { body: body instanceof Uint8Array ? body as BodyInit : JSON.stringify(body) }),
    }),
  );

const files = (person: Person, method: string, path: string, body?: unknown) =>
  send(person, method, `file-center/${path}`, body);

const administer = (person: Person, method: string, path: string, body?: unknown) =>
  send(person, method, `administration/apps/file-center/${path}`, body);

const listOf = async (person: Person, path: string) => await (await files(person, 'GET', path)).json() as Item[];
const foldersOf = async (person: Person) => (await listOf(person, 'folders')).map(({ name }) => name);

const filesOf = async (person: Person, query = '') =>
  (await (await files(person, 'GET', `files${query}`)).json() as { items: Item[]; total: number }).items;

const idOf = async (response: Response) => (await response.json() as Item).id;
const errorOf = async (response: Response) => [response.status, (await response.json() as { error: string }).error];

const createStorage = async (name: string, access: Record<string, string>) =>
  idOf(await administer('ada', 'POST', 'storages', { name, access }));

const createFolder = async (parentId: string, name: string) =>
  idOf(await files('eve', 'POST', 'folders', { parentId, name }));

async function upload(folderId: string, name: string, text = name): Promise<string> {
  const content = new TextEncoder().encode(text);
  const id = await idOf(await files('eve', 'POST', 'uploads', { folderId, name, size: content.length }));

  expect((await files('eve', 'PUT', `uploads/${id}`, content)).status).toBe(204);
  expect((await files('eve', 'POST', 'uploads/commit', { ids: [id] })).status).toBe(200);

  return id;
}

// Ada is the administrator, Eve may edit "Marketing", Vic may view it, Nor is in no group.
beforeAll(async () => {
  preparedFolder = mkdtempSync(join(tmpdir(), 'pico-apps-'));
  api = new ApiServer({ dataFolder: preparedFolder, apps: appServers, isSecure: true });

  const signIn = async (login: string) => {
    await api.accounts.saveUser(login, login, login);

    const response = await api.fetch(
      new Request('https://apps.example/api/session', {
        method: 'POST',
        headers: { Host: 'apps.example' },
        body: JSON.stringify({ login, password: login }),
      }),
    );
    const { user } = await response.json() as { user: { id: string } };

    return { id: user.id, cookie: response.headers.get('Set-Cookie')!.split(';')[0]! };
  };

  const [ada, eve, vic, nor] = await Promise.all(['ada', 'eve', 'vic', 'nor'].map(signIn));

  api.accounts.makeAdministrator('ada');
  cookies = { ada: ada!.cookie, eve: eve!.cookie, vic: vic!.cookie, nor: nor!.cookie };
  groups = {
    editors: api.accounts.directory.createGroup({ name: 'Editors', members: [eve!.id] }),
    viewers: api.accounts.directory.createGroup({ name: 'Viewers', members: [vic!.id, eve!.id] }),
  };
  api.close();
});

afterAll(() => rmSync(preparedFolder, { recursive: true }));

beforeEach(async () => {
  dataFolder = mkdtempSync(join(tmpdir(), 'pico-apps-'));
  cpSync(preparedFolder, dataFolder, { recursive: true });
  api = new ApiServer({ dataFolder, apps: appServers, isSecure: true });
  http = createServer((incoming, outgoing) => void answerWith((request) => api.fetch(request), incoming, outgoing));
  marketing = await createStorage('Marketing', { [groups.editors]: 'edit', [groups.viewers]: 'view' });
});

afterEach(() => {
  http.close();
  api.close();
  rmSync(dataFolder, { recursive: true });
});

describe('The storages', () => {
  it('are set up by administrators only', async () => {
    expect(await (await administer('ada', 'GET', 'storages')).json()).toEqual([
      { id: marketing, name: 'Marketing', access: { [groups.editors]: 'edit', [groups.viewers]: 'view' } },
    ]);
    expect((await administer('eve', 'GET', 'storages')).status).toBe(403);
    expect((await administer('eve', 'POST', 'storages', { name: 'Mine' })).status).toBe(403);
    expect((await administer('eve', 'PATCH', `storages/${marketing}`, { access: {} })).status).toBe(403);
  });

  it('are set up by an administrator who may not open the app, too', async () => {
    api.accounts.directory.setAppGroups('file-center', [groups.editors]);
    expect((await files('ada', 'GET', 'folders')).status).toBe(403);
    expect((await administer('ada', 'GET', 'storages')).status).toBe(200);
    expect((await administer('ada', 'GET', 'folders')).status).toBe(404);
    expect((await send('ada', 'GET', 'administration/apps/notes/storages')).status).toBe(404);
  });

  it('have a name of their own, and only levels there are', async () => {
    expect(await errorOf(await administer('ada', 'POST', 'storages', { name: ' marketing ' }))).toEqual([
      409,
      'name-taken',
    ]);
    expect(await errorOf(await administer('ada', 'POST', 'storages', { name: 'A/B' }))).toEqual([400, 'invalid']);
    expect(await errorOf(await administer('ada', 'POST', 'storages', { name: 'New', access: { x: 'own' } })))
      .toEqual([400, 'invalid']);
    expect((await administer('ada', 'PATCH', `storages/${marketing}`, { name: 'Brand' })).status).toBe(204);
    expect(await foldersOf('eve')).toEqual(['Files', 'Brand']);
  });

  it('are seen only with a level, by an administrator too', async () => {
    expect(await foldersOf('eve')).toEqual(['Files', 'Marketing']);
    expect(await foldersOf('vic')).toEqual(['Files', 'Marketing']);
    expect(await foldersOf('nor')).toEqual(['Files']);
    expect(await foldersOf('ada')).toEqual(['Files']);
  });

  it('say whether the user may only look; the highest level counts', async () => {
    expect((await listOf('eve', 'folders'))[1]!.readOnly).toBeUndefined();
    expect((await listOf('vic', 'folders'))[1]!.readOnly).toBe(true);
  });

  it('may be for everybody', async () => {
    await createStorage('Public', { everybody: 'view' });
    expect(await foldersOf('nor')).toEqual(['Files', 'Public']);
  });

  it('close at once when the level is taken away, or the user leaves the group', async () => {
    const id = await upload(marketing, 'Plan.pdf');

    expect((await files('vic', 'GET', `files/${id}/content`)).status).toBe(200);
    api.accounts.directory.updateGroup(groups.viewers, { members: [] });
    expect((await files('vic', 'GET', `files/${id}/content`)).status).toBe(404);

    await administer('ada', 'PATCH', `storages/${marketing}`, { access: {} });
    expect(await foldersOf('eve')).toEqual(['Files']);
  });
});

describe('Who may only view', () => {
  it('sees and downloads', async () => {
    const id = await upload(marketing, 'Plan.pdf', 'the plan');
    const response = await files('vic', 'GET', `files/${id}/content`);

    expect((await filesOf('vic')).map(({ name }) => name)).toEqual(['Plan.pdf']);
    expect(await response.text()).toBe('the plan');
    expect(response.headers.get('Content-Disposition')).toBe('attachment; filename*=UTF-8\'\'Plan.pdf');
  });

  it('changes nothing', async () => {
    const folder = await createFolder(marketing, 'Fair');
    const file = await upload(folder, 'Plan.pdf');

    const refused = [
      await files('vic', 'POST', 'folders', { parentId: marketing, name: 'Mine' }),
      await files('vic', 'PATCH', `folders/${folder}`, { name: 'Mine' }),
      await files('vic', 'PATCH', `files/${file}`, { name: 'Mine.pdf' }),
      await files('vic', 'POST', 'folders/move', { ids: [folder], parentId: marketing }),
      await files('vic', 'POST', 'files/move', { ids: [file], folderId: marketing }),
      await files('vic', 'POST', 'folders/trash', { ids: [folder] }),
      await files('vic', 'POST', 'files/trash', { ids: [file] }),
      await files('vic', 'POST', 'uploads', { folderId: folder, name: 'Mine.pdf', size: 1 }),
    ];

    for (const response of refused) {
      expect(await errorOf(response)).toEqual([403, 'read-only']);
    }

    expect(await foldersOf('eve')).toEqual(['Files', 'Marketing', 'Fair']);
    expect((await filesOf('eve')).map(({ name }) => name)).toEqual(['Plan.pdf']);
  });

  it('sees nothing of the trash, not even by an id', async () => {
    const file = await upload(marketing, 'Plan.pdf');

    await files('eve', 'POST', 'files/trash', { ids: [file] });
    expect(await listOf('vic', 'files/trash')).toEqual([]);
    expect((await files('vic', 'GET', `files/${file}/content`)).status).toBe(404);
    expect((await files('vic', 'POST', 'files/restore', { ids: [file] })).status).toBe(404);
    expect((await files('vic', 'POST', 'files/purge', { ids: [file] })).status).toBe(404);
    expect((await files('eve', 'GET', `files/${file}/content`)).status).toBe(200);
  });

  it('has favorites of their own', async () => {
    const file = await upload(marketing, 'Plan.pdf');

    expect((await files('vic', 'POST', 'files/favorite', { ids: [file], favorite: true })).status).toBe(204);
    expect((await files('vic', 'POST', 'folders/favorite', { ids: [marketing], favorite: true })).status).toBe(204);
    expect(await filesOf('vic', '?favorite')).toHaveLength(1);
    expect(await filesOf('eve', '?favorite')).toEqual([]);
    expect((await listOf('vic', 'folders'))[1]!.favorite).toBe(true);

    await files('vic', 'POST', 'files/favorite', { ids: [file], favorite: false });
    expect(await filesOf('vic', '?favorite')).toEqual([]);
  });
});

describe('Without a level', () => {
  it.each(['nor', 'ada'] as const)('nothing is there for %s', async (person) => {
    const folder = await createFolder(marketing, 'Fair');
    const file = await upload(folder, 'Plan.pdf');

    expect(await filesOf(person)).toEqual([]);
    expect(await filesOf(person, `?folderId=${folder}`)).toEqual([]);
    expect(await listOf(person, 'files/owners')).toEqual([]);

    const answers = [
      await files(person, 'GET', `files/${file}/content`),
      await files(person, 'PATCH', `files/${file}`, { name: 'X' }),
      await files(person, 'PATCH', `folders/${folder}`, { name: 'X' }),
      await files(person, 'POST', 'files/trash', { ids: [file] }),
      await files(person, 'POST', 'files/favorite', { ids: [file], favorite: true }),
      await files(person, 'POST', 'folders', { parentId: folder, name: 'X' }),
      await files(person, 'POST', 'uploads', { folderId: folder, name: 'X', size: 1 }),
      // As for one that is nowhere.
      await files(person, 'GET', 'files/nowhere/content'),
    ];

    expect(answers.map(({ status }) => status)).toEqual(answers.map(() => 404));
  });

  it('nothing gets in or out by a move', async () => {
    const secret = await createStorage('Secret', { administrators: 'edit' });
    const shared = await createStorage('Shared', { everybody: 'view' });
    const file = await upload(marketing, 'Plan.pdf');

    expect(await errorOf(await files('eve', 'POST', 'files/move', { ids: [file], folderId: secret })))
      .toEqual([404, 'not-found']);
    expect(await errorOf(await files('eve', 'POST', 'files/move', { ids: [file], folderId: shared })))
      .toEqual([403, 'read-only']);
  });
});

describe('The folders', () => {
  it('are created, renamed and moved, each name once in its place', async () => {
    const fair = await createFolder(marketing, 'Fair');
    const booth = await createFolder(fair, 'Booth');

    expect(await errorOf(await files('eve', 'POST', 'folders', { parentId: marketing, name: 'FAIR' })))
      .toEqual([409, 'name-taken']);
    expect((await files('eve', 'PATCH', `folders/${booth}`, { name: ' Stand ' })).status).toBe(200);
    expect(await errorOf(await files('eve', 'POST', 'folders/move', { ids: [fair], parentId: booth })))
      .toEqual([409, 'into-itself']);
    expect((await files('eve', 'POST', 'folders/move', { ids: [booth], parentId: marketing })).status).toBe(204);
    expect((await listOf('eve', 'folders')).find(({ id }) => id === booth))
      .toMatchObject({ name: 'Stand', parentId: marketing });
  });

  it('take the access of the storage they are moved to, with all that is in them', async () => {
    const internal = await createStorage('Internal', { [groups.editors]: 'edit' });
    const fair = await createFolder(marketing, 'Fair');
    const booth = await createFolder(fair, 'Booth');
    const file = await upload(booth, 'Plan.pdf');

    await files('eve', 'POST', 'folders/move', { ids: [fair], parentId: internal });
    expect(await foldersOf('vic')).toEqual(['Files', 'Marketing']);
    expect((await files('vic', 'GET', `files/${file}/content`)).status).toBe(404);
    expect((await files('eve', 'GET', `files/${file}/content`)).status).toBe(200);
  });

  it('are no storages: these stay as they are', async () => {
    const fair = await createFolder(marketing, 'Fair');

    const refused = [
      await files('eve', 'POST', 'folders', { parentId: 'root', name: 'Mine' }),
      await files('eve', 'PATCH', `folders/${marketing}`, { name: 'Mine' }),
      await files('eve', 'POST', 'folders/trash', { ids: [marketing] }),
      await files('eve', 'POST', 'folders/move', { ids: [fair], parentId: 'root' }),
    ];

    for (const response of refused) {
      expect(await errorOf(response)).toEqual([403, 'storage']);
    }
  });

  it('are changed all or not at all', async () => {
    const [a, b] = [await createFolder(marketing, 'A'), await createFolder(marketing, 'B')];

    expect((await files('eve', 'POST', 'folders/trash', { ids: [a, b, 'nowhere'] })).status).toBe(404);
    expect(await foldersOf('eve')).toEqual(['Files', 'Marketing', 'A', 'B']);
  });

  it('go into the trash and back with what is in them', async () => {
    const fair = await createFolder(marketing, 'Fair');
    const booth = await createFolder(fair, 'Booth');
    const file = await upload(booth, 'Plan.pdf');

    await files('eve', 'POST', 'files/trash', { ids: [file] });
    expect((await files('eve', 'POST', 'folders/trash', { ids: [fair, booth] })).status).toBe(204);
    expect(await foldersOf('eve')).toEqual(['Files', 'Marketing']);
    expect(await listOf('eve', 'folders/trash')).toHaveLength(2);
    expect(await errorOf(await files('eve', 'POST', 'files/restore', { ids: [file] })))
      .toEqual([409, 'parent-in-trash']);

    await createFolder(marketing, 'Fair');
    expect(await errorOf(await files('eve', 'POST', 'folders/restore', { ids: [fair] }))).toEqual([409, 'name-taken']);
  });

  it('are deleted for good only from the trash, with the contents of their files', async () => {
    const contents = join(dataFolder, 'apps/file-center');
    const fair = await createFolder(marketing, 'Fair');

    await upload(await createFolder(fair, 'Booth'), 'Plan.pdf');
    expect((await files('eve', 'POST', 'folders/purge', { ids: [fair] })).status).toBe(404);
    expect(readdirSync(contents)).toHaveLength(1);

    await files('eve', 'POST', 'folders/trash', { ids: [fair] });
    expect((await files('eve', 'POST', 'folders/purge', { ids: [fair] })).status).toBe(204);
    expect(readdirSync(contents)).toEqual([]);
    expect(await listOf('eve', 'folders/trash')).toEqual([]);
  });
});

describe('The files', () => {
  it('are searched, sorted and paged', async () => {
    await upload(marketing, 'Image 10.png', 'xxx');
    await upload(marketing, 'Image 9.png', 'x');
    await upload(marketing, 'Plan.pdf', 'xx');

    const namesOf = async (query: string) => (await filesOf('vic', query)).map(({ name }) => name);

    expect(await namesOf('?sort=name:asc')).toEqual(['Image 9.png', 'Image 10.png', 'Plan.pdf']);
    expect(await namesOf('?sort=size:desc&offset=1&limit=1')).toEqual(['Plan.pdf']);
    expect(await namesOf('?text=IMAGE&sort=name:desc')).toEqual(['Image 10.png', 'Image 9.png']);
    expect(await namesOf('?kind=document&owner=eve')).toEqual(['Plan.pdf']);
    expect(await namesOf('?owner=vic')).toEqual([]);
    expect(await namesOf(`?before=${new Date(Date.now() - 60_000).toISOString()}`)).toEqual([]);
    expect((await files('vic', 'GET', 'files?sort=secret:asc')).status).toBe(400);
    expect((await files('vic', 'GET', 'files?limit=-1')).status).toBe(400);
  });

  it('are counted by their folders, only those the user sees', async () => {
    const fair = await createFolder(marketing, 'Fair');
    const old = await upload(fair, 'Old.pdf');

    await upload(fair, 'Plan.pdf');
    await upload(marketing, 'Logo.svg');
    await files('eve', 'POST', 'files/trash', { ids: [old] });
    expect(await (await files('vic', 'GET', 'files/counts')).json()).toEqual({ [fair]: 1, [marketing]: 1 });
    expect(await (await files('nor', 'GET', 'files/counts')).json()).toEqual({});
  });

  it('stay when their owner is deleted', async () => {
    const id = await upload(marketing, 'Plan.pdf');
    const eve = api.accounts.directory.listUsers().find(({ login }) => login === 'eve')!;

    expect((await send('ada', 'DELETE', `administration/users/${eve.id}`)).status).toBe(204);
    expect((await files('vic', 'GET', `files/${id}/content`)).status).toBe(200);
  });
});

describe('An upload', () => {
  const start = async (size: number) =>
    idOf(await files('eve', 'POST', 'uploads', { folderId: marketing, name: 'Film.mp4', size }));

  it('arrives in pieces, one of them twice, and is seen once it is committed', async () => {
    const id = await start(6);
    const piece = (offset: number, text: string) =>
      files('eve', 'PUT', `uploads/${id}?offset=${offset}`, new TextEncoder().encode(text));

    await piece(0, 'abc');
    expect(await errorOf(await files('eve', 'POST', 'uploads/commit', { ids: [id] }))).toEqual([409, 'incomplete']);
    await piece(3, 'def');
    await piece(3, 'def');
    expect(await filesOf('eve')).toEqual([]);

    expect((await piece(5, 'too long')).status).toBe(400);
    expect(await (await files('eve', 'POST', 'uploads/commit', { ids: [id] })).json())
      .toMatchObject([{ id, name: 'Film.mp4', folderId: marketing }]);
    expect(await (await files('vic', 'GET', `files/${id}/content`)).text()).toBe('abcdef');
  });

  it('leaves no gap', async () => {
    const id = await start(6);

    expect((await files('eve', 'PUT', `uploads/${id}?offset=3`, new Uint8Array(3))).status).toBe(400);
  });

  it('is only its user\'s', async () => {
    await administer('ada', 'PATCH', `storages/${marketing}`, { access: { everybody: 'edit' } });

    const id = await start(1);

    expect((await files('vic', 'PUT', `uploads/${id}`, new Uint8Array(1))).status).toBe(404);
    expect((await files('vic', 'POST', 'uploads/commit', { ids: [id] })).status).toBe(404);
    expect((await files('vic', 'DELETE', `uploads/${id}`)).status).toBe(404);
  });

  it('ends with the right to edit', async () => {
    const id = await start(1);

    await files('eve', 'PUT', `uploads/${id}`, new Uint8Array(1));
    await administer('ada', 'PATCH', `storages/${marketing}`, { access: { [groups.viewers]: 'view' } });
    expect(await errorOf(await files('eve', 'POST', 'uploads/commit', { ids: [id] }))).toEqual([403, 'read-only']);
  });

  it('leaves nothing when it is given up', async () => {
    const id = await start(1);

    expect((await files('eve', 'DELETE', `uploads/${id}`)).status).toBe(204);
    expect(readdirSync(join(dataFolder, 'apps/file-center'))).toEqual([]);
  });
});

it('sends a file of several megabytes over HTTP, and refuses a piece that is too large', async () => {
  await new Promise<void>((resolve) => http.listen(0, '127.0.0.1', resolve));

  const url = `http://127.0.0.1:${(http.address() as AddressInfo).port}/api/file-center`;
  const headers = { Cookie: cookies.eve };
  const content = new Uint8Array(3 * 1024 * 1024).map((_, index) => index % 251);
  const id = await idOf(
    await files('eve', 'POST', 'uploads', { folderId: marketing, name: 'Ü (1).bin', size: content.length }),
  );

  const put = (offset: number, length: number) =>
    fetch(`${url}/uploads/${id}?offset=${offset}`, {
      method: 'PUT',
      headers,
      body: content.slice(offset, offset + length),
    });

  expect((await put(0, content.length)).status).toBe(413);

  for (let offset = 0; offset < content.length; offset += 1024 * 1024) {
    expect((await put(offset, 1024 * 1024)).status).toBe(204);
  }

  await files('eve', 'POST', 'uploads/commit', { ids: [id] });

  const response = await fetch(`${url}/files/${id}/content`, { headers });

  expect(response.headers.get('Content-Disposition')).toBe('attachment; filename*=UTF-8\'\'%C3%9C%20%281%29.bin');
  expect(Buffer.from(await response.arrayBuffer()).equals(Buffer.from(content))).toBe(true);
});
