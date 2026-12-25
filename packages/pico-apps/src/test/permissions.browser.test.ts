import { describe, expect, it } from 'vitest';

import { accounts, errors, login, page, pathOf, titlesOf } from './browser-fixture.js';

// An app with a build of its own, which only shows what the user may do.
const code = `
  class Board extends HTMLElement {
    connectedCallback() {
      this.textContent = ['publish', 'print'].map((each) => each + ': ' + this.host.may(each)).join(', ');
    }
  }

  export const app = { apiVersion: 1, element: Board };
`;

const board = {
  id: 'board',
  title: { en: 'Board' },
  description: { en: 'Messages for everybody' },
  icon: '/apps/world-clock/icon.svg',
  module: '/apps/board/index.js',
  permissions: [
    { id: 'publish', label: { en: 'Publish messages' } },
    { id: 'print', label: { en: 'Print the board' } },
  ],
};

const openDialog = () => page.locator('internal-dialogs-dialog-1');

async function install(...apps: readonly object[]): Promise<void> {
  await page.route('**/apps.json', (route) => route.fulfill({ json: apps }));
  await page.route('**/apps/board/index.js*', (route) => route.fulfill({ contentType: 'text/javascript', body: code }));
}

async function editGroup(name: string): Promise<void> {
  await page.goto('/administration/users/groups');
  await page.getByRole('row', { name: new RegExp(name) }).getByRole('button', { name: 'Edit' }).click();
  await openDialog().getByLabel('Name').waitFor();
}

async function save(): Promise<void> {
  await openDialog().getByRole('button', { name: 'Save' }).click();
  await openDialog().waitFor({ state: 'detached' });
}

describe('The permissions of an app', { timeout: 30_000 }, () => {
  it('are given to a group, and asked for by the app', async () => {
    const name = `Editors ${login}`;
    const userId = accounts.directory.listUsers().find((user) => user.login === login)!.id;
    const groupId = accounts.directory.createGroup({ name, members: [userId], permissions: ['gone/print'] });

    accounts.makeAdministrator(login);
    await install(board);
    await page.goto('/board');
    await page.getByText('publish: false, print: false').waitFor();

    await editGroup(name);
    await openDialog().getByRole('checkbox', { name: 'Publish messages' }).check();
    await save();

    // Also the one of an app that is not there is still the group's.
    expect(accounts.directory.listGroups().find(({ id }) => id === groupId)?.permissions)
      .toEqual(['board/publish', 'gone/print']);

    await page.goto('/board');
    await page.getByText('publish: true, print: false').waitFor();

    await editGroup(name);
    expect(await openDialog().getByRole('checkbox', { name: 'Publish messages' }).isChecked()).toBe(true);
    await openDialog().getByRole('checkbox', { name: 'Publish messages' }).uncheck();
    await save();
    await page.goto('/board');
    await page.getByText('publish: false, print: false').waitFor();
    expect(errors).toEqual([]);
  });

  it('decide who writes notes', async () => {
    const userId = accounts.directory.listUsers().find((user) => user.login === login)!.id;
    const name = `Writers ${login}`;
    const groupId = accounts.directory.createGroup({ name, members: [userId], permissions: ['notes/create'] });
    const newNote = () => page.getByRole('button', { name: 'New note' });

    accounts.makeAdministrator(login);
    await page.goto('/notes/new?title=Kept');
    await page.getByRole('button', { name: 'Delete' }).waitFor();
    await expect.poll(titlesOf).toEqual(['Kept']);

    await editGroup(name);
    await openDialog().getByRole('checkbox', { name: 'Create notes' }).uncheck();
    await save();
    expect(accounts.directory.listGroups().find(({ id }) => id === groupId)?.permissions).toEqual([]);

    // Only to read, also by another app's link.
    await page.goto('/notes/new?title=Another');
    await page.getByText('Choose a note to read it.').waitFor();
    expect(pathOf()).toBe('/notes');
    expect(await newNote().count()).toBe(0);
    await page.getByRole('button', { name: /^Kept/ }).click();
    await page.getByLabel('Title').waitFor();
    expect(await page.getByLabel('Title').isEditable()).toBe(false);
    expect(await page.getByLabel('Text').isEditable()).toBe(false);
    expect(await page.getByRole('button', { name: 'Delete' }).count()).toBe(0);
    expect(await titlesOf()).toEqual(['Kept']);
    expect(errors).toEqual([]);
  });
});
