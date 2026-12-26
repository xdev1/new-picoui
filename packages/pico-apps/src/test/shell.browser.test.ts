import { describe, expect, it } from 'vitest';

import {
  accounts,
  allowNotes,
  baseURL,
  browser,
  chooseApp,
  chooseInUserMenu,
  chooseSetting,
  createStorage,
  errors,
  heading,
  login,
  openSettings,
  page,
  pathOf,
} from './browser-fixture.js';

const WORLD_CLOCK = '**/apps/world-clock/index.js*';

describe('The shell', { timeout: 30_000 }, () => {
  it('opens both kinds of apps from its start page, and goes back', async () => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Notes', exact: true }).filter({ hasText: 'Short texts' }).click();
    await heading('Notes').waitFor();
    expect(pathOf()).toBe('/notes');
    expect(await page.title()).toBe('Notes – App Desk');

    await chooseApp('World clock');
    await heading('World clock').waitFor();
    expect(pathOf()).toBe('/world-clock');
    expect(await page.locator('pico-app-notes').count()).toBe(0);

    await page.goBack();
    await heading('Notes').waitFor();
    expect(errors).toEqual([]);
  });

  it('gives the user and the theme to an app with its own picoui', async () => {
    await page.goto('/world-clock');
    await page.getByText('Hello Ada Lovelace').waitFor();

    // The card asks the app's own provider: the theme has reached it.
    const hasTheme = await page.locator('pico-app-world-clock').evaluate((app) => {
      const { theme } = (app as unknown as { host: { theme: unknown } }).host;

      return (app.querySelector('world-clock-app-root') as unknown as { theme: unknown }).theme === theme;
    });

    expect(hasTheme).toBe(true);
  });

  it('opens the settings by the user\'s menu, in an app of their own', async () => {
    await page.goto('/notes');
    await heading('Notes').waitFor();
    await chooseInUserMenu('Settings');
    await heading('Look').waitFor();
    expect(pathOf()).toBe('/settings/appearance');

    await page.goBack();
    await heading('Notes').waitFor();
  });

  it('changes the language of itself and of both apps', async () => {
    allowNotes();
    await page.goto('/');
    await chooseSetting('Language', 'Language', 'Deutsch');
    await chooseApp('Weltzeituhr');
    await heading('Weltzeituhr').waitFor();
    expect(await page.locator('html').getAttribute('lang')).toBe('de-DE');

    await chooseApp('Notizen');
    await page.getByRole('button', { name: 'Neue Notiz' }).waitFor();
    await page.reload();
    await page.getByRole('button', { name: 'Neue Notiz' }).waitFor();
    expect(errors).toEqual([]);
  });

  it('keeps the color scheme', async () => {
    await page.goto('/');
    await openSettings('Look');
    await page.getByText('Dark', { exact: true }).click();
    await page.reload();
    await page.getByRole('button', { name: 'Apps', exact: true }).waitFor();
    expect(await page.locator('html').evaluate((html) => getComputedStyle(html).colorScheme)).toBe('dark');
  });

  it('gives the accent color to both apps, and keeps it', async () => {
    // The button of the app's own picoui, by the theme of its own provider.
    const accentOf = (root: string) =>
      page.locator(root).evaluate((provider) =>
        (provider as unknown as { theme: { accentColor: string } }).theme.accentColor
      );

    allowNotes();
    await page.goto('/');
    await chooseSetting('Look', 'Accent color', 'Teal');
    await chooseApp('World clock');
    await heading('World clock').waitFor();
    expect(await accentOf('world-clock-app-root')).toContain('#12b886');

    await chooseApp('Notes');

    const newNote = page.getByRole('button', { name: 'New note' });

    await newNote.waitFor();
    expect(await newNote.evaluate((button) => getComputedStyle(button).backgroundColor)).toBe('rgb(18, 184, 134)');

    await page.reload();
    await newNote.waitFor();
    expect(await newNote.evaluate((button) => getComputedStyle(button).backgroundColor)).toBe('rgb(18, 184, 134)');
    expect(errors).toEqual([]);
  });

  it('changes the theme at once, keeps it, and the accent with it', async () => {
    const themeOf = () =>
      page.locator('ui-app-root').first().evaluate((provider) => {
        const { fieldFocusIndicator, accentColor } =
          (provider as unknown as { theme: { fieldFocusIndicator: string; accentColor: string } }).theme;

        return [fieldFocusIndicator, accentColor.includes('#12b886')];
      });

    await page.goto('/');
    await chooseSetting('Look', 'Accent color', 'Teal');
    expect(await themeOf()).toEqual(['ring', true]);

    await chooseSetting('Look', 'Theme', 'Fluent UI style');
    expect(await themeOf()).toEqual(['line', true]);

    await expect.poll(async () => (await (await page.request.get('/api/session')).json()).settings?.theme)
      .toBe('fluent');
    await page.reload();
    await heading('Look').waitFor();
    expect(await themeOf()).toEqual(['line', true]);
    expect(errors).toEqual([]);
  });

  it('has the apps in one menu, which marks the current one', async () => {
    await page.goto('/notes');
    await heading('Notes').waitFor();

    const menu = page.getByRole('button', { name: 'Apps', exact: true });

    expect(await menu.getAttribute('aria-current')).toBe('true');
    await menu.click();

    const app = (name: RegExp) => page.locator('[popover]:popover-open').getByRole('button', { name });

    expect(await app(/^Notes/).getAttribute('aria-current')).toBe('page');
    expect(await app(/^World clock/).getAttribute('aria-current')).toBe(null);
    expect(await app(/^Settings/).count()).toBe(0);
  });

  it('has a task for each opened app, until it is closed', async () => {
    const bar = page.getByRole('toolbar', { name: 'Open pages' });
    const task = (name: string) => bar.getByRole('button', { name, exact: true });
    const close = (name: string) => bar.getByRole('button', { name: `Close ${name}` });

    await page.goto('/');
    await page.getByRole('button', { name: 'Notes', exact: true }).filter({ hasText: 'Short texts' }).waitFor();
    expect(await bar.count()).toBe(0);

    await chooseApp('Notes');
    await heading('Notes').waitFor();
    await chooseApp('World clock');
    await heading('World clock').waitFor();
    await openSettings('Look');
    expect(await bar.getByRole('button', { name: /^(?!Close)/ }).allTextContents()).toEqual(['Notes', 'World clock']);

    await task('Notes').click();
    await heading('Notes').waitFor();
    expect(pathOf()).toBe('/notes');

    // The current one: the next one shows.
    await close('Notes').click();
    await heading('World clock').waitFor();
    expect(await task('Notes').count()).toBe(0);

    await close('World clock').click();
    await page.getByRole('button', { name: 'Notes', exact: true }).filter({ hasText: 'Short texts' }).waitFor();
    expect(pathOf()).toBe('/');
    expect(await bar.count()).toBe(0);
    expect(errors).toEqual([]);
  });

  it('leads to the profile by the user\'s menu', async () => {
    await page.goto('/notes');
    await page.getByRole('button', { name: /Ada Lovelace/ }).click();
    expect(await page.getByRole('menuitem').allTextContents()).toEqual(['Profile', 'Settings', 'Sign out']);

    await page.getByRole('menuitem', { name: 'Profile' }).click();
    await heading('Profile').waitFor();
    expect(pathOf()).toBe('/settings/personal/profile');
    expect(errors).toEqual([]);
  });

  it('says so when there is no such app', async () => {
    await page.goto('/boards/b1');
    await page.getByText('There is no such app').waitFor();
    await page.getByRole('button', { name: 'To the start page' }).click();
    await page.getByRole('button', { name: 'Notes', exact: true }).filter({ hasText: 'Short texts' }).waitFor();
    expect(pathOf()).toBe('/');
  });

  it('keeps running when an app cannot be loaded, and tries again', async () => {
    await page.route(WORLD_CLOCK, (route) => route.fulfill({ status: 500 }));
    await page.goto('/world-clock');
    await page.getByText('World clock could not be loaded').waitFor();

    await chooseApp('Notes');
    await heading('Notes').waitFor();

    await page.goBack();
    await page.getByText('World clock could not be loaded').waitFor();
    await page.unroute(WORLD_CLOCK);
    await page.getByRole('button', { name: 'Try again' }).click();
    await heading('World clock').waitFor();
  });

  it('does not start an app of another version of the interface', async () => {
    await page.route(WORLD_CLOCK, (route) =>
      route.fulfill({
        contentType: 'text/javascript',
        body: 'export const app = { apiVersion: 99, element: class extends HTMLElement {} };',
      }));
    await page.goto('/world-clock');
    await page.getByText('World clock does not fit this version').waitFor();
  });

  it('leaves a slow app\'s note out of the next one', async () => {
    let answer = () => {};

    await page.route(WORLD_CLOCK, async (route) => {
      await new Promise<void>((resolve) => {
        answer = resolve;
      });
      await route.continue();
    });
    await page.goto('/world-clock');
    await chooseApp('Notes');
    await heading('Notes').waitFor();

    // Longer than the note's delay.
    await page.waitForTimeout(500);
    answer();
    await page.waitForTimeout(200);
    expect(await heading('Notes').count()).toBe(1);
    expect(await page.locator('pico-app-world-clock').count()).toBe(0);
  });

  it('shows the built-in apps without the list of the others', async () => {
    await page.route('**/apps.json', (route) => route.fulfill({ status: 500 }));
    await page.goto('/');
    await page.getByRole('button', { name: 'Notes', exact: true }).filter({ hasText: 'Short texts' }).waitFor();
    expect(await page.getByRole('button', { name: /^World clock/ }).count()).toBe(0);
  });
});

describe('The file center', { timeout: 30_000 }, () => {
  it('has its routes below its path, in the browser\'s history', async () => {
    const app = page.locator('pico-app-file-center');
    const id = await createStorage('Routes', { everybody: 'edit' });

    await page.goto('/file-center');
    await app.getByRole('button', { name: 'Files', exact: true }).click();
    await app.getByRole('treeitem', { name: 'Routes' }).waitFor();
    expect(pathOf()).toBe('/file-center/files');

    await app.getByRole('button', { name: 'Trash', exact: true }).click();
    await app.getByRole('button', { name: 'Back to Files' }).click();
    await page.waitForURL('**/file-center/files');

    await page.goto(`/file-center/files/${id}`);
    await app.getByRole('treeitem', { name: 'Routes', selected: true }).waitFor();

    // The shell's own entry leads to the app's start.
    await chooseApp('File center');
    await app.getByRole('treeitem', { name: 'Routes' }).waitFor({ state: 'detached' });
    expect(pathOf()).toBe('/file-center');
    expect(errors).toEqual([]);
  });

  it('gives the browser\'s history back when another app is chosen', async () => {
    await createStorage('History', { everybody: 'view' });

    const isNative = () => page.evaluate(() => String(history.pushState).includes('native code'));

    await page.goto('/file-center/files');
    await page.getByRole('treeitem', { name: 'History' }).waitFor();
    expect(await isNative()).toBe(false);

    await chooseApp('Notes');
    await heading('Notes').waitFor();
    expect(await isNative()).toBe(true);

    await page.goBack();
    await page.getByRole('treeitem', { name: 'History' }).waitFor();
    expect(pathOf()).toBe('/file-center/files');
    expect(errors).toEqual([]);
  });

  it('has the shell\'s theme in its own CSS', async () => {
    await page.goto('/file-center');

    const color = await page.locator('pico-app-file-center').evaluate((app) =>
      app.style.getPropertyValue('--ui-accent-color')
    );

    expect(color).toContain('#7950f2');
  });
});

describe('The settings of an app', { timeout: 30_000 }, () => {
  const treeEntry = (name: string) => page.locator('.configuration__tree').getByRole('button', { name, exact: true });

  const settingsOf = (id: string) => page.locator(`pico-settings-${id}`);

  it('are its own element in the settings, and it follows them', async () => {
    await page.goto('/settings/apps');
    await treeEntry('World clock').click();
    expect(pathOf()).toBe('/settings/apps/world-clock');

    await settingsOf('world-clock').getByLabel('Tokyo').click();
    await settingsOf('world-clock').getByLabel('24 hours').click();
    await settingsOf('world-clock').getByLabel('Show the seconds').click();
    await page.getByRole('button', { name: 'Open app' }).click();

    const cardOf = (city: string) => page.locator(`pico-app-world-clock world-clock-card[heading="${city}"]`);

    await cardOf('Berlin').waitFor();
    expect(await cardOf('Tokyo').count()).toBe(0);
    expect(await cardOf('Berlin').locator('world-clock-heading').textContent()).toMatch(/^\d\d:\d\d:\d\d$/);

    await page.goBack();
    await settingsOf('world-clock').getByLabel('Tokyo').waitFor();
    expect(await settingsOf('world-clock').getByLabel('Tokyo').isChecked()).toBe(false);
    expect(errors).toEqual([]);
  });

  it('say so when a choice is not saved', async () => {
    await page.goto('/settings/apps/world-clock');

    const seconds = settingsOf('world-clock').getByLabel('Show the seconds');

    await seconds.waitFor();
    await page.route('**/api/settings/world-clock', (route) => route.abort());
    await seconds.click();
    await settingsOf('world-clock').getByText('Not saved.').waitFor();
    await page.unroute('**/api/settings/world-clock');
    await seconds.click();
    await settingsOf('world-clock').getByText('Not saved.').waitFor({ state: 'hidden' });
    expect(await (await page.request.get('/api/settings/world-clock')).json()).toEqual({ showsSeconds: false });
  });

  it('follow the language', async () => {
    await page.goto('/settings');
    await chooseSetting('Language', 'Language', 'Deutsch');
    await page.goto('/settings/apps/world-clock');
    await settingsOf('world-clock').getByLabel('Sekunden anzeigen').waitFor();
  });

  it('may be missing, or fail to load', async () => {
    await page.route(WORLD_CLOCK, (route) => route.fulfill({ status: 500 }));
    await page.goto('/settings/apps/notes');
    await page.getByText('Notes has nothing to configure.').waitFor();
    await treeEntry('World clock').click();
    await page.getByText('The settings could not be loaded').waitFor();
    expect(errors).toEqual([]);
  });
});

describe('The settings and the administration', { timeout: 30_000 }, () => {
  const tree = () => page.locator('.configuration__tree');

  it('has a page per entry of its trees, and finds one in every subject', async () => {
    await page.goto('/settings');
    await heading('Profile').waitFor();
    await tree().getByRole('button', { name: 'Password', exact: true }).click();
    await heading('Password').waitFor();
    expect(pathOf()).toBe('/settings/personal/password');

    const search = tree().getByRole('textbox', { name: 'Search' });

    await search.fill('accent');
    await tree().getByRole('button', { name: 'Password', exact: true }).waitFor({ state: 'detached' });
    await search.press('Enter');
    await heading('Look').waitFor();
    expect(pathOf()).toBe('/settings/appearance/look');

    await search.fill('nothing like this');
    await tree().getByText('Nothing matches your search.').waitFor();
    await search.press('Escape');
    await tree().getByRole('button', { name: 'Start', exact: true }).waitFor();
    expect(errors).toEqual([]);
  });

  it('has the users and the groups of the server for an administrator', async () => {
    accounts.makeAdministrator(login);
    await page.goto('/');
    await chooseApp('Users', 'Administration');
    await heading('All users').waitFor();
    await tree().getByRole('button', { name: 'Groups', exact: true }).click();
    await heading('Groups').waitFor();
    expect(pathOf()).toBe('/administration/users/groups');

    const row = (text: string) => page.getByRole('row').filter({ hasText: text });

    await page.getByRole('button', { name: 'New group' }).click();
    await page.getByRole('textbox', { name: /^Name/ }).fill('Office');
    await page.getByRole('button', { name: 'Create' }).click();
    await page.getByText('Office', { exact: true }).waitFor();

    await tree().getByRole('button', { name: 'All users', exact: true }).click();
    await page.getByRole('button', { name: 'New user' }).click();
    await page.getByRole('textbox', { name: /^Name/ }).fill('Grace Hopper');
    await page.getByRole('textbox', { name: 'User name' }).fill(login);
    await page.getByRole('textbox', { name: 'Password' }).fill('compiler');
    await page.getByRole('combobox', { name: 'Groups' }).click();
    await page.getByRole('option', { name: 'Office' }).click();
    await page.getByRole('button', { name: 'Create' }).click();

    // The login is taken: the form stays, with what was typed.
    await page.getByText('Another user has this user name.').waitFor();
    await page.getByRole('textbox', { name: 'User name' }).fill('grace');
    await page.getByRole('button', { name: 'Create' }).click();

    // Each test before has made a user: she may be on the table's second page.
    const search = page.locator('.configuration__page').getByRole('textbox', { name: 'Search' });

    // The drawer takes the focus with it when it is gone.
    await expect.poll(() => page.locator('dialog[open]').count()).toBe(0);
    await search.fill('Grace');
    await search.press('Enter');
    await row('Grace Hopper').getByText('Office').waitFor();

    await row('Grace Hopper').getByRole('button', { name: 'More' }).click();
    await page.getByRole('menuitem', { name: 'Lock' }).click();
    await page.getByText('Locked', { exact: true }).waitFor();

    await row('Grace Hopper').getByRole('button', { name: 'More' }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await row('Grace Hopper').waitFor({ state: 'detached' });
    expect(errors).toEqual([]);
  });

  it('shows the email address in the user\'s menu, once an administrator gave one', async () => {
    accounts.makeAdministrator(login);
    await page.goto('/administration/users/all');

    const search = page.locator('.configuration__page').getByRole('textbox', { name: 'Search' });
    const openMenu = () => page.getByRole('button', { name: /Ada Lovelace/ }).first().click();

    await openMenu();
    await page.getByRole('menuitem', { name: 'Settings' }).waitFor();
    expect(await page.getByText('ada@example.com').count()).toBe(0);
    await page.keyboard.press('Escape');

    await search.fill(login);
    await search.press('Enter');
    await page.getByRole('row').filter({ has: page.getByText(login, { exact: true }) })
      .getByRole('button', { name: 'Edit' }).click();
    await page.getByRole('textbox', { name: 'Email' }).fill('ada@example.com');
    await page.getByRole('button', { name: 'Save' }).click();
    await page.getByRole('cell', { name: 'ada@example.com' }).waitFor();

    await page.reload();
    await heading('All users').waitFor();
    await openMenu();
    await page.locator('.user-header-detail:visible').getByText('ada@example.com').waitFor();
    expect(errors).toEqual([]);
  });

  it('marks the shown subject of the administration in its menu', async () => {
    const menu = page.getByRole('button', { name: 'Administration', exact: true }).first();
    const entry = (name: RegExp) => page.locator('[popover]:popover-open').getByRole('button', { name });

    accounts.makeAdministrator(login);
    await page.goto('/administration');
    await heading('All users').waitFor();
    await menu.click();
    expect(await menu.getAttribute('aria-current')).toBe('true');
    expect(await entry(/^Users/).getAttribute('aria-current')).toBe('page');

    await entry(/^System/).click();
    await heading('Server').waitFor();
    expect(pathOf()).toBe('/administration/system');

    await page.goBack();
    await heading('All users').waitFor();
    await menu.click();
    expect(await entry(/^Users/).getAttribute('aria-current')).toBe('page');
    await page.keyboard.press('Escape');

    // Also after a way of the app's own.
    await page.getByRole('button', { name: 'System', exact: true }).click();
    await heading('Server').waitFor();
    await menu.click();
    expect(await entry(/^System/).getAttribute('aria-current')).toBe('page');
    expect(await page.getByRole('toolbar', { name: 'Open pages' }).count()).toBe(0);
    expect(errors).toEqual([]);
  });

  it('limits an app to a group, and hides it from the others', async () => {
    accounts.makeAdministrator(login);
    await page.goto('/administration/apps/world-clock');
    await page.getByRole('combobox', { name: 'Only for' }).click();
    await page.getByRole('option', { name: 'Administrators' }).click();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await page.getByText('Saved', { exact: true }).first().waitFor();

    const other = await browser.newPage({ baseURL });

    try {
      await accounts.saveUser('other', 'Grace Hopper', 'other');
      await other.request.post('/api/session', { data: { login: 'other', password: 'other' } });
      await other.goto('/world-clock');
      await other.getByText('There is no such app').waitFor();
      await other.getByRole('button', { name: 'Apps', exact: true }).click();
      await other.getByRole('button', { name: /^Notes/ }).waitFor();
      expect(await other.getByRole('button', { name: /^World clock/ }).count()).toBe(0);
    } finally {
      await other.close();
      await page.request.put('/api/administration/apps/world-clock', { data: { groups: [] } });
    }

    expect(errors).toEqual([]);
  });

  it('has no administration for anybody else', async () => {
    await page.goto('/');
    await page.getByRole('button', { name: /^Notes/ }).first().waitFor();
    expect(await page.getByRole('button', { name: 'Administration' }).count()).toBe(0);
    await chooseInUserMenu('Settings');
    await heading('Look').waitFor();
    expect((await page.request.get('/api/administration/users')).status()).toBe(403);
  });

  it('shows the tree or the page in a narrow window', async () => {
    await page.setViewportSize({ width: 420, height: 760 });
    await page.goto('/settings/personal');
    await tree().getByRole('button', { name: 'Password', exact: true }).click();
    await heading('Password').waitFor();
    expect(await tree().isVisible()).toBe(false);

    await page.goBack();
    await tree().waitFor();
    expect(await heading('Profile').isVisible()).toBe(false);
  });

  it('finds the apps and the settings by the box in the bar, or by its key', async () => {
    const field = page.getByRole('combobox', { name: 'Search' });
    const box = page.getByRole('button', { name: 'Search', exact: true });

    await page.goto('/');
    await box.click();
    await field.fill('clo');
    expect(await page.getByRole('option').allTextContents()).toEqual([expect.stringContaining('World clock')]);
    await field.press('Enter');
    await heading('World clock').waitFor();
    expect(pathOf()).toBe('/world-clock');
    await box.waitFor();

    await page.keyboard.press('Control+k');
    await field.fill('settings');
    await page.getByRole('option', { name: /^Settings/ }).click();
    await heading('Look').waitFor();

    // Only what the user may open.
    await box.click();
    await field.fill('groups');
    await page.getByText('No matches').waitFor();
    await page.keyboard.press('Escape');

    await page.setViewportSize({ width: 420, height: 760 });
    await expect.poll(() => page.locator('.shell__search-box').count()).toBe(0);
    await box.click();
    await field.waitFor();
    expect(errors).toEqual([]);
  });
});
