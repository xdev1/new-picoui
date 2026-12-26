import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

import { accounts, createStorage, errors, heading, login, page } from './browser-fixture.js';

const app = () => page.locator('pico-app-file-center');
const storages = () => page.locator('pico-administration-file-center');
const button = (name: string) => app().getByRole('button', { name, exact: true });
const toast = (text: string) => page.getByText(text).first();

// The open dialog: its content is beside the native one in the DOM.
const openDialog = () => page.locator('internal-dialogs-dialog-1');

const userId = () => accounts.directory.listUsers().find((user) => user.login === login)!.id;

// A group of the test's user; its id.
const joinGroup = (name: string) => accounts.directory.createGroup({ name: `${name} ${login}`, members: [userId()] });

const fileOf = (name: string, content: string | Buffer) => ({
  name,
  mimeType: 'application/octet-stream',
  buffer: Buffer.from(content),
});

async function upload(...files: ReturnType<typeof fileOf>[]): Promise<void> {
  await button('Upload').click();
  await page.locator('input[type="file"]').setInputFiles(files);

  const dialog = openDialog();

  await expect.poll(() => dialog.getByText('Uploaded', { exact: true }).count(), { timeout: 10_000 }).toBe(
    files.length,
  );
  await dialog.getByRole('button', { name: 'Apply' }).click();
  await dialog.waitFor({ state: 'detached' });
}

describe('The storages in the administration', { timeout: 30_000 }, () => {
  it('are made and changed there, also by who may not open the app', async () => {
    const name = `Marketing ${login}`;
    const groupId = accounts.directory.createGroup({ name: `Editors ${login}`, members: [] });

    accounts.makeAdministrator(login);
    accounts.directory.setAppGroups('file-center', [groupId]);

    try {
      await page.goto('/administration/apps/file-center');
      await storages().getByRole('button', { name: 'New storage' }).click();

      const dialog = openDialog();

      await dialog.getByRole('button', { name: 'Create' }).click();
      await dialog.getByText('Please enter a name.').waitFor();
      await dialog.getByLabel('Name').fill(name);
      await dialog.getByRole('combobox', { name: 'May edit' }).click();
      await page.getByRole('option', { name: `Editors ${login}` }).click();
      await dialog.getByRole('button', { name: 'Create' }).click();
      await dialog.waitFor({ state: 'detached' });

      const row = storages().getByRole('row', { name: new RegExp(name) });

      await expect.poll(() => row.innerText()).toMatch(/Editors.*\s+Nobody else/);

      await row.getByRole('button', { name: 'Edit' }).click();
      await dialog.getByRole('combobox', { name: 'May view' }).click();
      await page.getByRole('option', { name: 'Everybody' }).click();
      await dialog.getByRole('button', { name: 'Save' }).click();
      await expect.poll(() => row.innerText()).toMatch(/Editors.*\s+Everybody/);
      expect(errors).toEqual([]);
    } finally {
      accounts.directory.setAppGroups('file-center', []);
    }
  });

  it('are not there for an app without them', async () => {
    accounts.makeAdministrator(login);
    await page.goto('/administration/apps/notes');
    await page.getByRole('button', { name: 'Save' }).waitFor();
    expect(await page.locator('pico-administration-notes').count()).toBe(0);
    expect(await page.getByRole('status').count()).toBe(0);
  });

  it('ask before changes are lost', async () => {
    accounts.makeAdministrator(login);
    await page.goto('/administration/apps/file-center');
    await storages().getByRole('button', { name: 'New storage' }).click();
    await openDialog().getByLabel('Name').fill('Lost');
    await page.keyboard.press('Escape');
    await page.getByText(/Discard/).first().waitFor();
  });
});

describe('The file center', { timeout: 40_000 }, () => {
  it('has the files of the server, for who may edit', async () => {
    const id = await createStorage(`Files ${login}`, { [joinGroup('Editors')]: 'edit' });
    // More than one piece.
    const content = Buffer.alloc(1024 * 1024 + 10, 'pico');

    await page.goto(`/file-center/files/${id}`);
    await button('New folder').click();
    await openDialog().getByLabel('Name').fill('Fair');
    await openDialog().getByRole('button', { name: 'Create' }).click();
    await toast('Folder "Fair" created').waitFor();

    await upload(fileOf('Plan.pdf', content), fileOf('Empty.txt', ''));
    await toast('2 files uploaded').waitFor();

    // It is on the server, not in the page.
    await page.reload();

    const row = (name: string) => app().getByRole('row', { name: new RegExp(name) });

    await row('Plan.pdf').dblclick();

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      openDialog().getByRole('button', { name: 'Download' }).click(),
    ]);

    expect(download.suggestedFilename()).toBe('Plan.pdf');
    expect(content.equals(await readFile(await download.path()))).toBe(true);
    await page.keyboard.press('Escape');
    await openDialog().waitFor({ state: 'detached' });

    // The double click selected the row: the toolbar has "New folder" again without a selection.
    await button('Clear selection').first().click();

    // What the server refuses is said in the dialog, which stays.
    await button('New folder').click();
    await openDialog().getByLabel('Name').fill('fair');
    await openDialog().getByRole('button', { name: 'Create' }).click();
    await page.getByText('This name is already taken here.').waitFor();
    await openDialog().getByRole('button', { name: 'Cancel' }).click();

    await row('Empty.txt').getByRole('checkbox').click();
    await button('Delete').click();
    await openDialog().getByRole('button', { name: 'Move to trash' }).click();
    await row('Empty.txt').waitFor({ state: 'detached' });
    expect(errors).toEqual([]);
  });

  it('lets who may only view change nothing', async () => {
    const id = await createStorage(`Read ${login}`, { [joinGroup('Viewers')]: 'view' });

    await page.goto(`/file-center/files/${id}`);
    await app().getByText('You may view and download what is in this storage, but not change it.').waitFor();
    await app().getByText('This folder is empty.', { exact: true }).waitFor();
    expect(await button('Up').count()).toBe(1);
    expect(await button('New folder').count()).toBe(0);
    expect(await button('Upload').count()).toBe(0);
  });

  it('does not show a storage to anybody else', async () => {
    const id = await createStorage(`Secret ${login}`, {});

    await page.goto(`/file-center/files/${id}`);
    await app().getByText('This folder does not exist (anymore).').waitFor();
    expect(await app().getByText(`Secret ${login}`).count()).toBe(0);
  });

  it('says when the server does not answer, and tries again', async () => {
    await page.route('**/api/file-center/**', (route) => route.abort());
    await page.goto('/file-center/files');
    await app().getByText('The server cannot be reached. Please try again.').waitFor();

    await page.unroute('**/api/file-center/**');
    await button('Try again').click();
    await app().getByText('The storages where the folders and files are kept.').waitFor();
    expect(await heading('File center').count()).toBeLessThanOrEqual(1);
  });

  it('keeps the saved filters of the tables with the user', async () => {
    await createStorage(`Filters ${login}`, { everybody: 'view' });
    await page.goto('/file-center/recent');
    await button('Filters').click();
    await page.getByRole('button', { name: 'Save as…' }).click();
    await page.getByRole('textbox', { name: 'Name', exact: true }).fill('This month');
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'This month' }).waitFor();

    await page.reload();
    await button('Filters').click();
    await page.getByRole('button', { name: /This month|Saved filters/ }).click();
    await page.getByRole('menuitemradio', { name: 'This month' }).or(page.getByRole('menuitem', { name: 'This month' }))
      .first().waitFor();
  });
});
