import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { shellApps } from '../main/apps.js';
import { button, chooseInMenu, errors, heading, open, page, pathOf, signIn } from './browser-fixture.js';

const menu = () => page.getByRole('navigation', { name: 'Menu' });
const notFound = () => page.getByText('Not found', { exact: true });

describe('The shell', { timeout: 30_000 }, () => {
  it('lists the user\'s workspaces at its start, and opens one', async () => {
    await open('/', 'Workspaces');
    await button(/^Globex/).waitFor();
    await button(/^Acme .*Administrator$/).click();
    await heading('Dashboard').waitFor();
    await menu().getByRole('button', { name: 'World clock' }).waitFor();

    expect(pathOf()).toBe('/acme');
    expect(await menu().getByRole('button').allTextContents()).toEqual(
      expect.arrayContaining(['Chat', 'Files', 'Notes', 'Organizer', 'World clock']),
    );
    expect(errors).toEqual([]);
  });

  it('opens an app by the navigation, keeps it as a task, and goes back', async () => {
    await open('/acme', 'Dashboard');
    await menu().getByRole('button', { name: 'World clock' }).click();
    await heading('World clock').waitFor();
    expect(pathOf()).toBe('/acme/world-clock');

    await menu().getByRole('button', { name: 'Notes' }).click();
    await heading('Notes').waitFor();
    expect(pathOf()).toBe('/acme/notes');

    const tasks = page.getByRole('toolbar', { name: 'Open pages' });

    await tasks.getByRole('button', { name: 'World clock', exact: true }).waitFor();
    await page.goBack();
    await heading('World clock').waitFor();
    expect(pathOf()).toBe('/acme/world-clock');

    await tasks.getByRole('button', { name: 'Close Notes' }).click();
    await tasks.getByRole('button', { name: 'Notes', exact: true }).waitFor({ state: 'detached' });
    expect(errors).toEqual([]);
  });

  it('leads back to where the user left an app, by its entry and its task', async () => {
    await open('/acme/notes/trash', 'Trash');
    await menu().getByRole('button', { name: 'World clock' }).click();
    await heading('World clock').waitFor();

    await menu().getByRole('button', { name: 'Notes' }).click();
    await heading('Trash').waitFor();
    expect(pathOf()).toBe('/acme/notes/trash');
    expect(errors).toEqual([]);
  });

  it('says so where there is no such workspace or page', async () => {
    await page.goto('/nowhere');
    await page.getByText('There is no such workspace, or you are no member of it.').waitFor();
    await button('Your workspaces').click();
    await heading('Workspaces').waitFor();
    expect(pathOf()).toBe('/');

    await page.goto('/acme/nothing');
    await notFound().waitFor();
  });

  it('changes a personal setting only with Save, and asks before it drops changes', async () => {
    const scheme = () => page.evaluate(() => document.documentElement.dataset['scheme']);

    await open('/acme/desk/settings/appearance/look', 'Look');
    expect(await button('Save').isDisabled()).toBe(true);

    await page.getByText('Dark', { exact: true }).click();
    expect(await scheme()).toBe('system');

    await button('Save').click();
    await page.getByText('Saved', { exact: true }).waitFor();
    expect(await scheme()).toBe('dark');
    expect(await button('Save').isDisabled()).toBe(true);

    // Leaving with a change that is not saved: asked, and dropped.
    await page.getByText('Light', { exact: true }).click();
    await page.getByRole('navigation', { name: 'Appearance' }).getByRole('button', { name: 'Start' }).click();
    await page.getByText('Discard your changes? They are not saved yet.').waitFor();
    await button('Discard').last().click();
    await heading('Start').waitFor();
    expect(await scheme()).toBe('dark');
    expect(errors).toEqual([]);
  });

  it('keeps the administration from a member who is no administrator', async () => {
    await open('/globex', 'Dashboard');
    await button(/^Account/).click();
    await page.getByRole('menuitem', { name: 'Personal settings' }).waitFor();
    await page.keyboard.press('Escape');
    expect(await button('Administration').count()).toBe(0);

    await page.goto('/globex/desk/admin');
    await notFound().waitFor();
  });

  it('signs out, and in again as another user', async () => {
    await open('/acme', 'Dashboard');
    await chooseInMenu(/^Account: Alex Morgan$/, 'Sign out');
    await heading('Sign in').waitFor();

    await signIn('anna.keller@example.test', 'wrong');
    await page.getByRole('alert').first().waitFor();
    expect(await button(/^Account/).count()).toBe(0);

    await signIn('anna.keller@example.test', 'demo');
    await button('Account: Anna Keller').waitFor();
    await heading('Dashboard').waitFor();
    expect(errors).toEqual([]);
  });

  it('has an administrator and a member to sign in with, each by that word as the user name or in the address', async () => {
    await open('/acme', 'Dashboard');
    await chooseInMenu(/^Account: Alex Morgan$/, 'Sign out');
    await heading('Sign in').waitFor();

    await signIn('member', 'wrong');
    await page.getByRole('alert').first().waitFor();
    await signIn('member', 'member');
    await heading('Dashboard').waitFor();
    await button(/^Account/).waitFor();
    expect(await button('Administration').count()).toBe(0);

    await chooseInMenu(/^Account/, 'Sign out');
    await heading('Sign in').waitFor();
    await signIn('admin@example.test', 'admin');
    await button('Account: Alex Morgan').waitFor();
    await button('Administration').first().waitFor();
    expect(errors).toEqual([]);
  });

  it('moves an installed app in the administration: the top bar has that order', async () => {
    const entries = async () => (await menu().getByRole('button').allTextContents()).map((text) => text.trim());

    await open('/acme', 'Dashboard');
    await button('Administration').first().click();
    await page.getByRole('navigation', { name: 'Workspace' }).getByRole('button', { name: 'Apps' }).click();
    await page.getByRole('tab', { name: 'Installed (5)' }).waitFor();

    const before = (await entries()).filter((entry) => entry === 'Chat' || entry === 'Files');

    expect(before).toEqual(['Chat', 'Files']);

    const handle = page.getByRole('row', { name: /Chat/ }).getByRole('button', { name: 'Move row' });

    await handle.focus();
    await page.keyboard.press('Alt+ArrowDown');

    await expect
      .poll(async () => (await entries()).filter((entry) => entry === 'Chat' || entry === 'Files'))
      .toEqual(['Files', 'Chat']);

    // The other apps are sorted, not moved.
    await page.getByRole('tab', { name: 'Available (1)' }).click();
    expect(await button('Move row').count()).toBe(0);
    expect(errors).toEqual([]);
  });

  it('uninstalls an app in the administration: it leaves the navigation, and its page is gone', async () => {
    await open('/acme', 'Dashboard');
    await button('Administration').first().click();
    await heading('Administration').waitFor();
    await page.getByRole('navigation', { name: 'Workspace' }).getByRole('button', { name: 'Apps' }).click();
    await page.getByRole('tab', { name: 'Installed (5)' }).waitFor();

    await page.getByRole('row', { name: /World clock/ }).getByRole('button', { name: 'Uninstall' }).click();
    // The dialog's buttons are after the rows' in the document.
    await page.getByText('Uninstall "World clock"?').waitFor();
    await button('Uninstall').last().click();
    await page.getByRole('tab', { name: 'Installed (4)' }).waitFor();
    await page.getByRole('tab', { name: 'Available (2)' }).waitFor();
    await menu().getByRole('button', { name: 'World clock' }).waitFor({ state: 'detached' });
    await menu().getByRole('button', { name: 'Notes' }).waitFor();
    expect(errors).toEqual([]);
  });

  it('lets an app open the files of another one: registered, installed, then offered by Files', async () => {
    await open('/acme/files/workspace', 'Workspace');
    await page.getByRole('treeitem', { name: 'Contracts' }).click();

    const file = page.getByRole('row', { name: /Supplier agreement\.txt/ });

    await file.waitFor();
    expect(await file.getByRole('button', { name: 'Open in Viewer' }).count()).toBe(0);

    // The made-up app of the tests, registered by its module's URL as the shell registers its own apps.
    // As a text: the test runner would rewrite an `import()` in a function for the page.
    await page.evaluate(`(async () => {
      const { backend } = await import('/src/main/backend.ts');
      const { appRecordOf } = await import('/src/main/apps.ts');

      await backend().catalog.register(await appRecordOf('/src/test/viewer-app.ts'));
    })()`);

    await button('Administration').first().click();
    await page.getByRole('navigation', { name: 'Workspace' }).getByRole('button', { name: 'Apps' }).click();
    await page.getByRole('tab', { name: 'Available (2)' }).click();
    await page.getByRole('row', { name: /Viewer/ }).getByRole('button', { name: 'Install' }).click();
    await page.getByRole('tab', { name: 'Installed (6)' }).waitFor();

    // Files offers it for the kinds of files it opens, and the shell leads to it with the file.
    await menu().getByRole('button', { name: 'Files' }).click();
    await page.getByRole('treeitem', { name: 'Marketing' }).click();
    await page.getByRole('treeitem', { name: 'Contracts' }).click();
    await file.getByRole('button', { name: 'Open in Viewer' }).click();
    await page.getByText(/^Viewer at file\/[\w-]+$/).waitFor();
    expect(pathOf()).toMatch(/^\/acme\/viewer\/file\/[\w-]+$/);
    expect(errors).toEqual([]);
  });

  it('registers the apps it ships with at an operator\'s start, and offers nobody to register one', async () => {
    await open('/acme', 'Dashboard');
    expect(await page.getByRole('menuitem', { name: 'Catalog' }).count()).toBe(0);
    await button('Administration').first().click();
    await page.getByRole('navigation', { name: 'Workspace' }).getByRole('button', { name: 'Apps' }).click();

    // Office is no app of the demo's start: the shell registered it.
    await page.getByRole('tab', { name: 'Available (1)' }).click();
    await page.getByRole('row', { name: /Office/ }).getByRole('button', { name: 'Install' }).waitFor();
    expect(await page.getByRole('button', { name: 'Register app' }).count()).toBe(0);
    expect(await page.getByRole('button', { name: 'Remove' }).count()).toBe(0);

    await page.goto('/desk/catalog');
    await page.getByText('There is no such workspace, or you are no member of it.').waitFor();
  });
});

describe('The apps the shell registers', () => {
  it('are the folders of `apps/`', () => {
    const folders = readdirSync(join(import.meta.dirname, '../../apps'), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);

    expect([...shellApps].sort()).toEqual(folders.sort());
  });
});
