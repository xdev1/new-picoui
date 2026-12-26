import { beforeEach, describe, expect, it } from 'vitest';

import {
  accounts,
  allowNotes,
  baseURL,
  browser,
  chooseApp,
  chooseSetting,
  errors,
  login,
  page,
  pathOf,
  savedNotes,
  signIn,
  signInButton,
  titlesOf,
} from './browser-fixture.js';

beforeEach(() => allowNotes());

describe('The notes', { timeout: 30_000 }, () => {
  it('has a URL per note, which a reload opens again', async () => {
    await page.goto('/notes');
    await page.getByRole('button', { name: 'New note' }).click();
    await page.getByLabel('Title').fill('Groceries');
    await page.getByLabel('Text').fill('Milk');
    expect(pathOf()).toMatch(/^\/notes\/[\w-]{36}$/);

    await page.reload();
    await page.getByLabel('Title').waitFor();
    expect(await page.getByLabel('Title').inputValue()).toBe('Groceries');
    expect(await page.getByLabel('Text').inputValue()).toBe('Milk');

    // The shell's own entry leads to the app's start.
    await chooseApp('Notes');
    await page.getByText('Choose a note').waitFor();
    expect(pathOf()).toBe('/notes');
  });

  it('makes one note for another app\'s link', async () => {
    await page.goto('/world-clock');
    await page.getByRole('button', { name: 'New note' }).last().click();
    await page.getByLabel('Title').waitFor();
    expect(await page.getByLabel('Title').inputValue()).toBe('Call Tokyo');

    await page.reload();
    await page.getByLabel('Title').waitFor();
    expect(await savedNotes()).toHaveLength(1);
    expect(errors).toEqual([]);
  });

  it('deletes a note after a question', async () => {
    await page.goto('/notes/new?title=Old');
    await page.getByRole('button', { name: 'Delete' }).click();
    await page.getByText('Delete the note “Old”?').waitFor();
    // The question's, after the form's.
    await page.getByRole('button', { name: 'Delete' }).last().click();
    await page.getByText('Choose a note').waitFor();
    expect(pathOf()).toBe('/notes');
    await expect.poll(savedNotes).toEqual([]);
  });

  it('keeps what is typed right before another app, and shows it on the way back', async () => {
    await page.goto('/notes/new');
    await page.getByLabel('Title').fill('Quick');
    await chooseApp('World clock');
    await chooseApp('Notes');
    await page.getByRole('button', { name: /^Quick/ }).waitFor();
    await expect.poll(titlesOf).toEqual(['Quick']);
  });

  it('says that a change is not saved, and saves it later', async () => {
    await page.goto('/notes');
    await page.getByRole('button', { name: 'New note' }).waitFor();
    await page.route('**/api/notes/*', (route) => route.abort());
    await page.getByRole('button', { name: 'New note' }).click();
    await page.getByLabel('Title').fill('Offline');

    const retry = page.getByRole('button', { name: 'Not saved: try again' });

    await retry.waitFor();
    await page.unroute('**/api/notes/*');
    await retry.click();
    await retry.waitFor({ state: 'detached' });
    expect(await titlesOf()).toEqual(['Offline']);
  });

  it('can be loaded again after a failure', async () => {
    await page.route('**/api/notes', (route) => route.fulfill({ status: 500 }));
    await page.goto('/notes/new?title=Late');
    await page.getByText('The notes could not be loaded').waitFor();
    await page.unroute('**/api/notes');
    await page.getByRole('button', { name: 'Try again' }).click();
    await page.getByLabel('Title').waitFor();
    expect(await page.getByLabel('Title').inputValue()).toBe('Late');
  });
});

describe('The sign-in', { timeout: 30_000 }, () => {
  it('comes before everything, at any URL, and leads to it', async () => {
    await page.context().clearCookies();
    await page.goto('/notes');
    await signInButton().waitFor();
    expect(await page.locator('ui-cockpit').count()).toBe(0);

    // Not closed by Escape.
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');

    await signIn(login, 'wrong');
    await page.getByText('The user name or the password is wrong.').waitFor();

    await signIn(login);
    await page.getByRole('button', { name: 'New note' }).waitFor();
    expect(pathOf()).toBe('/notes');
    expect(errors).toEqual([]);
  });

  it('ends with "Sign out", after the last change is saved', async () => {
    await page.goto('/notes/new');
    await page.getByLabel('Title').fill('Last words');
    await page.getByRole('button', { name: /Ada Lovelace/ }).click();
    await page.getByRole('menuitem', { name: 'Sign out' }).click();
    await signInButton().waitFor();
    expect(pathOf()).toBe('/');
    expect((await page.request.get('/api/notes')).status()).toBe(401);

    await signIn(login);
    await page.getByRole('button', { name: 'Notes', exact: true }).filter({ hasText: 'Short texts' }).waitFor();
    expect(await titlesOf()).toEqual(['Last words']);
  });

  it('comes again when the session has ended, over what is typed, which is then saved', async () => {
    await page.goto('/notes/new');
    await page.getByLabel('Title').waitFor();
    // The new note is saved: else that may ask for the sign-in before anything is typed.
    await expect.poll(savedNotes).toHaveLength(1);
    await page.context().clearCookies();
    await page.getByLabel('Title').fill('Long day');
    await page.getByText('Your session has ended.').waitFor();

    // No search over it.
    await page.keyboard.press('Control+k');
    expect(await page.locator('ui-quick-search[open]').count()).toBe(0);
    await signIn(login);
    await signInButton().waitFor({ state: 'hidden' });
    expect(await page.getByLabel('Title').inputValue()).toBe('Long day');
    await expect.poll(titlesOf).toEqual(['Long day']);
  });

  it('gives nothing of one user to another in a second tab', async () => {
    await accounts.saveUser(`${login}-other`, 'Bob', 'other');
    await page.goto('/notes/new');
    await page.getByLabel('Title').waitFor();
    await expect.poll(savedNotes).toHaveLength(1);
    await page.request.post('/api/session', { data: { login: `${login}-other`, password: 'other' } });
    await page.getByLabel('Title').fill('Private');
    await page.getByText('Your session has ended.').waitFor();
    expect(await savedNotes()).toEqual([]);

    // As the other one: everything shown is theirs.
    await signIn(`${login}-other`, 'other');
    await page.getByText('There is no such note').waitFor();
    expect(await savedNotes()).toEqual([]);
  });

  it('brings the user\'s settings to another browser', async () => {
    await page.goto('/');
    await chooseSetting('Language', 'Language', 'Deutsch');
    await expect.poll(async () => (await (await page.request.get('/api/session')).json()).settings?.locale)
      .toBe('de-DE');

    const context = await browser.newContext({ baseURL, locale: 'en-US' });
    const other = await context.newPage();

    await other.goto('/');
    await other.getByLabel('User name').fill(login);
    await other.locator('ui-password-field input').fill(login);
    await other.getByRole('button', { name: 'Sign in' }).click();
    await other.getByRole('button', { name: /^Weltzeituhr/ }).waitFor();
    await context.close();
  });

  it('says so when the server does not answer', async () => {
    await page.route('**/api/session', (route) => route.abort());
    await page.goto('/');
    await page.getByText('The server does not answer').waitFor();
    await page.unroute('**/api/session');
    await page.getByRole('button', { name: 'Try again' }).click();
    await page.getByRole('button', { name: 'Apps', exact: true }).waitFor();
  });
});
