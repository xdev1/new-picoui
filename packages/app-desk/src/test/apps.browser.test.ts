import { describe, expect, it } from 'vitest';

import { button, chooseInMenu, errors, heading, open, page, pathOf } from './browser-fixture.js';

// Each app on its adapter for the page's memory: it shows its made-up data, and one change of the user arrives.
describe('The apps', { timeout: 30_000 }, () => {
  it('Notes: lists the notes, and saves a new one', async () => {
    await open('/acme/notes', 'Notes');
    await button('Shopping list for the offsite').waitFor();

    await button('New note').click();
    await page.getByRole('textbox', { name: 'Title' }).fill('Minutes of the kickoff');
    await button('Save').click();
    await page.getByRole('status').getByText('Saved').waitFor();
    await button('Back').click();
    await button('Minutes of the kickoff').waitFor();
    expect(errors).toEqual([]);
  });

  it('Notes: the URL follows the place, and leads there again', async () => {
    await open('/acme/notes', 'Notes');
    await page.getByRole('treeitem', { name: /^Projects/ }).click();
    await heading('Projects').waitFor();
    expect(pathOf()).toMatch(/^\/acme\/notes\/category\/[\w-]+$/);

    await page.getByRole('navigation', { name: 'Modules' }).getByRole('button', { name: 'Trash' }).click();
    await heading('Trash').waitFor();
    expect(pathOf()).toBe('/acme/notes/trash');

    await page.goBack();
    await heading('Projects').waitFor();
    await page.goBack();
    await heading('All categories').waitFor();
    expect(pathOf()).toBe('/acme/notes');

    await button('Shopping list for the offsite').click();
    await page.getByRole('textbox', { name: 'Title' }).waitFor();

    const note = pathOf();

    expect(note).toMatch(/^\/acme\/notes\/note\/[\w-]+$/);

    // The same place in a page loaded anew.
    await page.goto('/acme/notes/favorites');
    await heading('Favorites').waitFor();
    await page.goto('/acme/notes/nowhere');
    await page.getByText('Not found', { exact: true }).waitFor();
    expect(errors).toEqual([]);
  });

  it('World clock: shows the cities, and removes one', async () => {
    await open('/acme/world-clock', 'World clock');
    await page.getByText('Tokyo', { exact: true }).waitFor();

    await button('Remove London').click();
    await button('Remove London').waitFor({ state: 'detached' });
    await button('Remove Tokyo').waitFor();
    expect(errors).toEqual([]);
  });

  it('Chat: shows a channel, and sends a message', async () => {
    await open('/acme/chat', 'general');
    await page.getByText('Who is in on Monday?').waitFor();

    await page.getByRole('textbox', { name: 'Message' }).fill('I am, from nine.');
    await button('Send').click();
    await page.getByText('I am, from nine.').waitFor();
    expect(errors).toEqual([]);
  });

  it('Chat: the URL follows the place, and leads there again', async () => {
    await open('/acme/chat', 'general');
    expect(pathOf()).toBe('/acme/chat/channel/general');

    const general = pathOf();

    await page.getByRole('region', { name: 'Conversations' }).getByRole('button', { name: /^launch/ }).click();
    await heading('launch').waitFor();
    expect(pathOf()).not.toBe(general);

    await page.getByRole('navigation', { name: 'Modules' }).getByRole('button', { name: 'People' }).click();
    await page.waitForURL('**/acme/chat/people');

    await page.goBack();
    await heading('launch').waitFor();
    await page.goBack();
    await heading('general').waitFor();
    expect(pathOf()).toBe(general);

    // The same place in a page loaded anew.
    await page.goto('/acme/chat/channels');
    await button('New channel').first().waitFor();
    expect(pathOf()).toBe('/acme/chat/channels');

    // A thread, and the page loaded anew with it.
    await open('/acme/chat/channel/general', 'general');
    await button('2 replies').click();
    await button('Close thread').waitFor();
    expect(pathOf()).toMatch(/^\/acme\/chat\/channel\/general\/thread\/[\w-]+$/);
    await page.reload();
    await button('Close thread').waitFor();
    await button('Close thread').click();
    await page.waitForURL('**/acme/chat/channel/general');

    await page.goto('/acme/chat/channel/nothing');
    await page.getByText('Not found', { exact: true }).waitFor();
    expect(errors).toEqual([]);
  });

  it('Files: shows the storage\'s folders, and opens one', async () => {
    await open('/acme/files', 'Storages');

    await page.getByRole('treeitem', { name: 'Contracts' }).click();
    await heading('Contracts').waitFor();
    await page.getByRole('row', { name: /Supplier agreement\.txt/ }).waitFor();
    expect(errors).toEqual([]);
  });

  it('Files: the URL follows the place, and leads there again', async () => {
    await open('/acme/files', 'Storages');
    await page.getByRole('treeitem', { name: 'Contracts' }).click();
    await heading('Contracts').waitFor();
    expect(pathOf()).toMatch(/^\/acme\/files\/folder\/[\w-]+$/);

    await page.getByRole('navigation', { name: 'Modules' }).getByRole('button', { name: 'Recent' }).click();
    await heading('Recent').waitFor();
    expect(pathOf()).toBe('/acme/files/recent');

    await page.goBack();
    await heading('Contracts').waitFor();
    await page.getByRole('row', { name: /Supplier agreement\.txt/ }).waitFor();

    // The same place in a page loaded anew.
    await open('/acme/files/workspace', 'Workspace');
    await page.getByRole('row', { name: /Contracts/ }).waitFor();
    await open('/acme/files/trash', 'Trash');
    await page.goto('/acme/files/folder/nothing');
    await page.getByText('Not found', { exact: true }).waitFor();
    expect(errors).toEqual([]);
  });

  it('Organizer: shows the mail, and the other modules', async () => {
    await open('/acme/organizer', 'Inbox');
    await page.getByText('6 messages').waitFor();

    const modules = page.getByRole('navigation', { name: 'Modules' });

    // Its places are in the URL's hash, the demo's own way.
    await modules.getByRole('button', { name: 'Calendar' }).click();
    await page.waitForURL('**/acme/organizer#organizer/calendar');
    await page.reload();
    await modules.getByRole('button', { name: 'Calendar' }).and(page.locator('[aria-current]')).waitFor();

    for (const module of ['Address book', 'Calendar', 'Tasks', 'Accounts']) {
      await modules.getByRole('button', { name: module }).click();
      await modules.getByRole('button', { name: module }).and(page.locator('[aria-current]')).waitFor();
    }

    expect(errors).toEqual([]);
  });

  it('Office: registered and installed, it opens a document from Files, and says what it lacks here', async () => {
    await open('/acme/files/workspace', 'Workspace');

    // Not one of the demo's apps (it needs a document server): registered by its module's URL.
    await chooseInMenu('Settings', 'Catalog');
    await button('Register app').click();
    await page.getByRole('textbox', { name: 'Module URL' }).fill('/apps/office/index.ts');
    await button('Register').click();
    await page.getByRole('row', { name: /^Office/ }).waitFor();

    await chooseInMenu(/^Account/, 'Workspaces');
    await button(/^Acme/).click();
    await chooseInMenu('Settings', 'Administration');
    await page.getByRole('navigation', { name: 'Workspace' }).getByRole('button', { name: 'Apps' }).click();
    await page.getByRole('tab', { name: 'Available (1)' }).click();
    await page.getByRole('row', { name: /Office/ }).getByRole('button', { name: 'Install' }).click();
    await page.getByRole('tab', { name: 'Installed (6)' }).waitFor();

    const menu = page.getByRole('navigation', { name: 'Menu' });

    await menu.getByRole('button', { name: 'Office' }).click();
    await page.getByText('No document open').waitFor();

    await menu.getByRole('button', { name: 'Files' }).click();
    await page.getByRole('treeitem', { name: 'Reports' }).click();
    await page.getByRole('row', { name: /Sales 2026\.csv/ }).getByRole('button', { name: 'Edit in Office' }).click();
    await page.getByText('Office needs a document server, which this demo does not have.').waitFor();
    expect(pathOf()).toMatch(/^\/acme\/office\/file\/[\w-]+$/);
    expect(errors).toEqual([]);
  });

  it('the dashboard: shows what the apps tell of themselves, and opens an app from its card', async () => {
    await open('/acme', 'Dashboard');
    await page.getByText('Recent notes').waitFor();
    await page.getByText('Supplier agreement.txt').waitFor();

    await button('Open Notes').click();
    await heading('Notes').waitFor();
    expect(errors).toEqual([]);
  });
});
