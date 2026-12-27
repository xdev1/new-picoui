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

  it('World clock: a city gets a name of the user\'s own, and its time zone\'s again', async () => {
    await open('/acme/world-clock', 'World clock');
    await button('Rename Tokyo').click();
    await page.getByRole('textbox', { name: /^Name/ }).fill('Head office');
    await button('Rename').click();
    await page.getByRole('dialog').waitFor({ state: 'hidden' });

    // The tile still says whose time it is.
    await page.getByText('Head office', { exact: true }).waitFor();
    await page.getByText(/Tokyo · /).waitFor();

    await button('Rename Head office').click();
    await button('Reset').click();
    await button('Rename Tokyo').waitFor();
    expect(await page.getByText('Head office').count()).toBe(0);
    expect(errors).toEqual([]);
  });

  it('World clock: a second city of a time zone that is shown is added, with its own name', async () => {
    await open('/acme/world-clock', 'World clock');
    await button('Add city').click();
    await page.getByRole('combobox', { name: /^City/ }).fill('Tokyo');
    await page.getByRole('option', { name: /^Tokyo/ }).click();
    await page.getByRole('textbox', { name: /^Name/ }).fill('Osaka');
    await button('Add').click();

    await page.getByRole('article', { name: 'Osaka', exact: true }).getByText(/Tokyo · /).waitFor();
    await page.getByRole('article', { name: 'Tokyo', exact: true }).waitFor();
    expect(errors).toEqual([]);
  });

  it('World clock: a city is moved by dragging it, and with Alt and an arrow key', async () => {
    await open('/acme/world-clock', 'World clock');

    const names = () => page.locator('.city-name').allTextContents();
    const tile = (city: string) => page.getByRole('article', { name: city, exact: true });
    const middleOf = async (city: string) => {
      const box = (await tile(city).boundingBox())!;

      return [box.x + box.width / 2, box.y + box.height / 2] as const;
    };

    await tile('Tokyo').waitFor();

    const [own, ...cities] = await names();
    const [first, ...others] = cities as [string, ...string[]];
    const last = others.at(-1)!;

    // The shell's cross-fade to the app may still run, and the page takes no press meanwhile: hovering waits for it.
    await tile(last).hover();

    // The last city onto the first one's place: the others move up.
    const [fromX, fromY] = await middleOf(last);
    const [toX, toY] = await middleOf(first);

    await page.mouse.move(fromX, fromY);
    await page.mouse.down();
    await page.mouse.move(fromX - 20, fromY, { steps: 2 });
    await page.mouse.move(toX, toY, { steps: 5 });
    await page.mouse.up();
    await expect.poll(names).toEqual([own, last, first, ...others.slice(0, -1)]);

    // Back with the keyboard: a place further, the focus still on the tile.
    await tile(last).focus();
    await page.keyboard.press('Alt+ArrowRight');
    await expect.poll(names).toEqual([own, first, last, ...others.slice(0, -1)]);
    await page.getByText(`${last}, place 2 of ${cities.length}`).waitFor({ state: 'attached' });
    await expect.poll(() => tile(last).evaluate((element) => element.matches(':focus'))).toBe(true);

    // The user's own time stays the first: nothing to drag there.
    expect(await tile(own!).getAttribute('tabindex')).toBeNull();
    expect(errors).toEqual([]);
  });

  it('Chat: shows a channel, and sends a message', async () => {
    await open('/acme/chat', 'general');
    await page.getByText('Who is in on Monday?').waitFor();

    await page.getByRole('textbox', { name: 'Message', exact: true }).fill('I am, from nine.');
    await button('Send').click();
    await page.getByText('I am, from nine.').waitFor();
    expect(errors).toEqual([]);
  });

  it('Chat: a search finds messages by a word and a modifier, and leads to one', async () => {
    await open('/acme/chat', 'Chat');
    await page.getByRole('region', { name: 'Conversations' }).getByRole('button', { name: /^general/ }).click();

    // A message to find, in the shown channel.
    const field = page.getByRole('textbox', { name: /^Message/ }).first();

    await field.fill('The quarterly zebra report is ready');
    await field.press('Enter');
    await page.getByText('The quarterly zebra report is ready').waitFor();

    const search = page.getByRole('textbox', { name: 'Search messages' });

    await search.fill('zebra');
    await search.press('Enter');
    await heading('Search').waitFor();
    expect(pathOf()).toBe('/acme/chat/search/zebra');

    const hit = page.getByRole('button', { name: /quarterly zebra report/ });

    await hit.waitFor();
    expect(await hit.locator('mark').textContent()).toBe('zebra');

    // Narrowed to a conversation that has no such message, then to the one that has it.
    await search.fill('zebra in:launch');
    await search.press('Enter');
    await page.getByText('No message fits.').waitFor();

    // What the field offers for a modifier.
    await search.fill('zebra in:gen');
    await page.getByRole('option', { name: /^general/ }).click();
    await search.press('Enter');
    await hit.waitFor();

    // Its place: the channel, with the message; Back leads to what was found.
    await hit.click();
    await page.getByRole('textbox', { name: /^Message/ }).first().waitFor();
    expect(pathOf()).toMatch(/^\/acme\/chat\/channel\//);
    await page.goBack();
    await hit.waitFor();
    expect(errors).toEqual([]);
  });

  it('Chat: the filter of the conversations shows only on demand', async () => {
    await open('/acme/chat', 'Chat');

    const list = page.getByRole('region', { name: 'Conversations' });
    const filter = page.getByRole('textbox', { name: 'Filter conversations' });

    await list.getByRole('button', { name: /^general/ }).waitFor();
    expect(await filter.count()).toBe(0);

    // Shown with the focus in it; it narrows the list.
    await button('Filter conversations').click();
    await page.keyboard.type('laun');
    await list.getByRole('button', { name: /^general/ }).waitFor({ state: 'detached' });
    await list.getByRole('button', { name: /^launch/ }).waitFor();

    // Escape empties it, then takes it away.
    await page.keyboard.press('Escape');
    await list.getByRole('button', { name: /^general/ }).waitFor();
    await page.keyboard.press('Escape');
    await filter.waitFor({ state: 'detached' });
    expect(errors).toEqual([]);
  });

  it('Chat: a new message to several people opens one conversation of them, the same one again', async () => {
    await open('/acme/chat', 'general');

    const write = async () => {
      await button('New message').click();

      const to = page.getByRole('combobox', { name: /^To/ });

      for (const name of ['Jonas', 'Mei']) {
        await to.fill(name);
        await page.getByRole('option', { name: new RegExp(name) }).click();
      }

      // The list stays open for more people, over the dialog's buttons: leaving the field closes it.
      await to.press('Tab');
      await button('Open').click();
      await heading('Jonas Weber, Mei Tanaka').waitFor();
      // The page takes no input while the dialog closes.
      await page.getByRole('dialog').waitFor({ state: 'hidden' });
    };

    await write();
    await page.getByText('Direct message of 3 people').waitFor();
    await page.getByText('No messages yet. Write the first one.').waitFor();

    const first = pathOf();

    await page.getByRole('textbox', { name: 'Message', exact: true }).fill('Lunch at twelve?');
    await button('Send').click();
    await page.getByText('Lunch at twelve?').waitFor();

    // The same people again: the conversation there is, not a second one.
    await page.getByRole('region', { name: 'Conversations' }).getByRole('button', { name: /^general/ }).click();
    await heading('general').waitFor();
    await write();
    expect(pathOf()).toBe(first);
    await page.getByText('Lunch at twelve?').waitFor();
    expect(errors).toEqual([]);

    // The channel opened last is kept by the browser, and this one is gone with the page's memory: the next test
    // starts in one that is there.
    await page.getByRole('region', { name: 'Conversations' }).getByRole('button', { name: /^general/ }).click();
    await heading('general').waitFor();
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

    // Above the storages there is no folder to upload into, or to make one in.
    expect(await button('Upload').count()).toBe(0);
    expect(await button('New folder').isDisabled()).toBe(true);

    await page.getByRole('treeitem', { name: 'Contracts' }).click();
    await heading('Contracts').waitFor();
    await page.getByRole('row', { name: /Supplier agreement\.txt/ }).waitFor();

    // "Upload" is the table's, "New folder" the tree's: each once.
    expect(await button('Upload').count()).toBe(1);
    expect(await button('New folder').count()).toBe(1);
    await button('Upload').click();
    await page.getByText('Upload to "Contracts"').waitFor();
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
    await page.getByText('1-50 of 206').waitFor();
    await page.getByRole('button', { name: 'Next page' }).click();
    await page.getByText('51-100 of 206').waitFor();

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

    // An account's menu: what is done with it without opening its settings.
    await chooseInMenu('Actions for Private', 'Test connection');
    await page.getByText('Connected to both mail servers', { exact: true }).waitFor();
    await chooseInMenu('Actions for Private', 'Make default');
    await page.getByText('Settings saved', { exact: true }).waitFor();

    expect(errors).toEqual([]);
  });

  it('Office: installed, it opens a document from Files, and says what it lacks here', async () => {
    await open('/acme/files/workspace', 'Workspace');

    // Not installed at the demo's start (it needs a document server), but registered like every app of the shell.
    await button('Administration').first().click();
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

  it('the dashboard: shows the shell\'s own numbers as tiles, each a way to what it counts', async () => {
    await open('/acme', 'Dashboard');

    const numbers = page.getByRole('region', { name: 'Numbers' });

    await numbers.getByRole('button', { name: /Activity.*in 24 hours/ }).waitFor();
    await numbers.getByRole('button', { name: /Apps\s*5\s*for you/ }).waitFor();
    // The made-up workspace has three unread notifications; choosing one reads it and opens its app.
    await numbers.getByRole('button', { name: /Notifications\s*3\s*unread/ }).click();
    await page.getByRole('button', { name: /mentioned you in a channel.*New/ }).click();
    await heading('Chat').waitFor();
    await page.getByRole('navigation', { name: 'Menu' }).getByRole('button', { name: 'Dashboard' }).click();
    await numbers.getByRole('button', { name: /Notifications\s*2\s*unread/ }).waitFor();

    // An administrator's way to the members.
    await numbers.getByRole('button', { name: /Members.*administrator/ }).click();
    await page.getByRole('tab', { name: /^Members \(/ }).waitFor();
    expect(pathOf()).toBe('/acme/desk/admin/workspace/members');
    expect(errors).toEqual([]);
  });

  it('the dashboard: starts what an app offers, and the search finds it too', async () => {
    await open('/acme', 'Dashboard');
    await page.getByText('Recent notes').waitFor();

    await button('New note').click();
    await heading('Notes').waitFor();
    await page.getByRole('textbox', { name: 'Title' }).waitFor();
    expect(pathOf()).toMatch(/^\/acme\/notes\/note\/[\w-]+$/);

    // The new note is an event of the workspace: the shell's number of them counts it.
    await page.getByRole('navigation', { name: 'Menu' }).getByRole('button', { name: 'Dashboard' }).click();
    await page.getByRole('region', { name: 'Numbers' }).getByRole('button', { name: /Activity\s*9\s*in 24 hours/ })
      .waitFor();

    await page.keyboard.press('Control+k');
    await page.getByRole('combobox').fill('upload');
    await page.getByRole('option', { name: /Upload files/ }).click();
    await page.getByRole('button', { name: 'Upload', exact: true }).waitFor();
    expect(await page.getByText(/^Upload to "/).count()).toBe(0);
    expect(pathOf()).toBe('/acme/files/workspace');
    expect(errors).toEqual([]);
  });

  it('the dashboard: the user hides a card and moves one, and resets it', async () => {
    await open('/acme', 'Dashboard');
    await page.getByText('Recent notes').waitFor();

    const cards = () => page.locator('desk-home-page .cards h2').allInnerTexts();

    expect((await cards()).slice(0, 2)).toEqual(['Today', 'Unread messages']);

    await button('Customize').click();
    await page.getByRole('switch', { name: 'Unread messages' }).click();
    await page.getByRole('button', { name: 'Move Storage' }).focus();
    await page.keyboard.press('Alt+ArrowUp');
    await page.keyboard.press('Alt+ArrowUp');
    await page.getByText('Storage, place 1 of 7').waitFor({ state: 'attached' });
    await button('Done').click();
    expect((await cards()).slice(0, 3)).toEqual(['Storage', 'Recent files', 'Recent notes']);

    // Kept: the dashboard has it again after another page.
    await page.getByRole('navigation', { name: 'Menu' }).getByRole('button', { name: 'World clock' }).click();
    await heading('World clock').waitFor();
    await page.getByRole('navigation', { name: 'Menu' }).getByRole('button', { name: 'Dashboard' }).click();
    await page.getByText('Recent notes').waitFor();
    expect((await cards())[0]).toBe('Storage');

    await button('Customize').click();
    await button('Reset').click();
    await button('Done').click();
    expect((await cards()).slice(0, 2)).toEqual(['Today', 'Unread messages']);
    expect(errors).toEqual([]);
  });

  it('the dashboard: keeps to one screen of cards, and shows the rest when asked', async () => {
    await open('/acme', 'Dashboard');
    await page.getByText('Recent notes').waitFor();
    expect(await page.getByText('World clock').count()).toBe(1);

    await button(/^Show \d+ more cards?$/).click();
    await page.getByRole('heading', { name: 'All notes' }).waitFor();
    await button('Show fewer cards').click();
    await page.getByRole('heading', { name: 'All notes' }).waitFor({ state: 'detached' });
    expect(errors).toEqual([]);
  });

  it('the dashboard: says whom to ask in a workspace without apps', async () => {
    await open('/globex', 'Dashboard');
    await page.getByText('No apps yet').waitFor();
    await page.getByText('Ask an administrator of the workspace to add apps.').waitFor();
    expect(errors).toEqual([]);
  });
});
