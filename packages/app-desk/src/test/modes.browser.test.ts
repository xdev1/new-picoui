import { describe, expect, it } from 'vitest';

import { button, chooseInMenu, errors, heading, page, pathOf } from './browser-fixture.js';

// How an instance is run (`InstanceSettings`): the made-up one takes it from the page's address, and the tab keeps it.
const menu = () => page.getByRole('navigation', { name: 'Menu' });
const adminPage = (name: string) => page.getByRole('navigation', { name: 'Workspace' }).getByRole('button', { name });

describe('An instance with one workspace', { timeout: 30_000 }, () => {
  it('opens its workspace at the start, with no list of workspaces anywhere', async () => {
    await page.goto('/?workspaces=one');
    await heading('Dashboard').waitFor();
    expect(pathOf()).toBe('/acme');

    await button(/^Account/).click();
    await page.getByRole('menuitem', { name: 'Sign out' }).waitFor();
    expect(await page.getByRole('menuitem', { name: 'Workspaces' }).count()).toBe(0);
    await page.keyboard.press('Escape');

    await chooseInMenu('Settings', 'Personal settings');
    await heading('Personal settings').waitFor();
    await page.getByRole('button', { name: 'Password' }).waitFor();
    expect(await page.getByRole('button', { name: 'Workspaces' }).count()).toBe(0);
    expect(errors).toEqual([]);
  });

  it('leads from an unknown address and from the start back into the workspace', async () => {
    await page.goto('/?workspaces=one');
    await heading('Dashboard').waitFor();

    // The tab keeps how its instance is run: these addresses do not say it again.
    await page.goto('/globex');
    await page.getByText('There is no such page.').waitFor();
    await button('To the start').click();
    await heading('Dashboard').waitFor();
    expect(pathOf()).toBe('/acme');
    expect(errors).toEqual([]);
  });

  it('lets its operator register an app on the administration\'s "Apps", with no word about other workspaces', async () => {
    await page.goto('/acme?workspaces=one');
    await heading('Dashboard').waitFor();
    await chooseInMenu('Settings', 'Administration');
    await heading('Administration').waitFor();
    await adminPage('Apps').click();

    await button('Register app').click();
    await page.getByRole('textbox', { name: 'Module URL' }).waitFor();
    expect(await page.getByText('Every workspace of this instance can then install it.').count()).toBe(0);
    await button('Cancel').click();
    expect(errors).toEqual([]);
  });
});

describe('An instance with fixed apps', { timeout: 30_000 }, () => {
  it('has every app in every workspace', async () => {
    await page.goto('/globex?apps=bundle');
    await heading('Dashboard').waitFor();

    expect(await menu().getByRole('button').allTextContents()).toEqual(
      expect.arrayContaining(['Chat', 'Files', 'Notes', 'Organizer', 'World clock']),
    );
    expect(errors).toEqual([]);
  });

  it('offers an administrator who an app is for, and neither to install nor to uninstall', async () => {
    await page.goto('/acme?apps=bundle');
    await heading('Dashboard').waitFor();
    await chooseInMenu('Settings', 'Administration');
    await heading('Administration').waitFor();
    await adminPage('Apps').click();

    const row = page.getByRole('row', { name: /World clock/ });

    await row.getByRole('button', { name: 'Access' }).waitFor();
    expect(await row.getByRole('button', { name: 'Uninstall' }).count()).toBe(0);
    expect(await page.getByRole('tab').count()).toBe(0);
    expect(await page.getByRole('button', { name: 'Register app' }).count()).toBe(0);
    expect(errors).toEqual([]);
  });
});
