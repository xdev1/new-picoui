import type { Dialog } from 'playwright';
import { beforeEach, describe, expect, it } from 'vitest';

import { accounts, chooseApp, errors, heading, login, page, pathOf, signIn, signInButton } from './browser-fixture.js';

// An app with a build of its own, with a router and a field; it tells each URL its router got.
const app = `
  class Draft extends HTMLElement {
    connectedCallback() {
      const { host } = this;
      const signal = (this.end = new AbortController()).signal;
      const render = () => {
        this.querySelector('output').textContent += location.pathname + ' ';
      };

      this.innerHTML = '<input aria-label="Draft"><button>Page 2</button><button>To notes</button><button>Load</button><output></output>';

      const [next, notes, load] = this.querySelectorAll('button');

      next.onclick = () => {
        history.pushState(null, '', host.basePath + '/2');
        render();
      };
      notes.onclick = () => host.open('/notes');
      load.onclick = () => host.settings.load();
      addEventListener('popstate', render, { signal });
      host.guardLeave(() => false);
      host.guardLeave(() => this.querySelector('input').value !== '');
      render();
    }

    disconnectedCallback() {
      this.end.abort();
    }
  }

  export const app = { apiVersion: 1, element: Draft };
`;

const draft = () => page.getByLabel('Draft');
const question = () => page.getByRole('dialog', { name: 'Discard unsaved changes?' });
// Until the question is gone: the next one may come right after it.
const keep = async () => {
  await page.getByRole('button', { name: 'Keep editing' }).click();
  await question().waitFor({ state: 'detached' });
};

const discard = () => page.getByRole('button', { name: 'Discard', exact: true }).click();
const chooseNotes = () => chooseApp('Notes');
const routed = async () => (await page.locator('output').textContent())?.trim().split(' ');

// The app after Notes in the history, on its second page, with something typed.
async function openDraft(): Promise<void> {
  await page.goto('/notes');
  await heading('Notes').waitFor();
  await chooseApp('World clock');
  await page.getByRole('button', { name: 'Page 2' }).click();
  await draft().fill('Hello');
}

describe('An app with unsaved changes', { timeout: 30_000 }, () => {
  beforeEach(async () => {
    await page.route(
      '**/apps/world-clock/index.js*',
      (route) => route.fulfill({ contentType: 'text/javascript', body: app }),
    );
  });

  it('is left for another one only after the question', async () => {
    await openDraft();
    await chooseNotes();
    await question().waitFor();
    expect(pathOf()).toBe('/world-clock/2');

    await keep();
    expect(pathOf()).toBe('/world-clock/2');
    expect(await draft().inputValue()).toBe('Hello');

    await page.getByRole('button', { name: 'To notes' }).click();
    await discard();
    await heading('Notes').waitFor();
    expect(pathOf()).toBe('/notes');
    expect(errors).toEqual([]);
  });

  it('is left at once without changes, and by its own router', async () => {
    await openDraft();
    await page.goBack();
    expect(pathOf()).toBe('/world-clock');
    expect(await routed()).toEqual(['/world-clock', '/world-clock/2', '/world-clock']);
    expect(await question().count()).toBe(0);

    await draft().fill('');
    await chooseNotes();
    await heading('Notes').waitFor();
    expect(await question().count()).toBe(0);
  });

  it('stays on the way back into another app, and its router learns nothing of it', async () => {
    await openDraft();

    // Over the app's first page, right to Notes.
    await page.evaluate(() => history.go(-2));
    await question().waitFor();
    await keep();
    await page.waitForURL('**/world-clock/2');
    expect(await draft().inputValue()).toBe('Hello');
    expect(await routed()).toEqual(['/world-clock', '/world-clock/2']);

    // The app's router gets its own steps again.
    await page.goBack();
    await expect.poll(routed).toEqual(['/world-clock', '/world-clock/2', '/world-clock']);

    await page.goBack();
    await question().waitFor();
    await discard();
    await heading('Notes').waitFor();
    expect(pathOf()).toBe('/notes');

    // The history is as it was.
    await page.goForward();
    await draft().waitFor();
    expect(await draft().inputValue()).toBe('');
    expect(errors).toEqual([]);
  });

  it('stays when the user goes back again while they are asked', async () => {
    await openDraft();
    await page.evaluate(() => history.go(-2));
    await question().waitFor();
    await page.evaluate(() => history.forward());
    await page.waitForURL('**/world-clock');
    await keep();
    await page.waitForURL('**/world-clock/2');
    expect(await draft().inputValue()).toBe('Hello');
    expect(await routed()).toEqual(['/world-clock', '/world-clock/2']);
  });

  it('keeps its task until the question is answered', async () => {
    const task = () => page.getByRole('toolbar', { name: 'Open pages' }).getByRole('button', { name: 'World clock' });

    await openDraft();
    await task().first().focus();
    await page.keyboard.press('Delete');
    await question().waitFor();
    await keep();
    expect(await task().count()).toBeGreaterThan(0);
    expect(await draft().inputValue()).toBe('Hello');

    await task().first().focus();
    await page.keyboard.press('Delete');
    await discard();
    await heading('Notes').waitFor();
    expect(await task().count()).toBe(0);
  });

  it('asks before signing out', async () => {
    const signOut = async () => {
      await page.getByRole('button', { name: 'Ada Lovelace' }).click();
      await page.getByRole('menuitem', { name: 'Sign out' }).click();
      await question().waitFor();
    };

    await openDraft();
    await signOut();
    await keep();
    expect(await draft().inputValue()).toBe('Hello');

    await signOut();
    await discard();
    await signInButton().waitFor();
    expect(errors).toEqual([]);
  });

  it('lets the browser ask before the tab is closed or reloaded, only with changes', async () => {
    const asked: string[] = [];

    page.on('dialog', (dialog: Dialog) => {
      asked.push(dialog.type());
      void dialog.accept();
    });

    await openDraft();
    await page.reload();
    await draft().waitFor();
    expect(asked).toEqual(['beforeunload']);

    await draft().fill('Hello');
    await draft().fill('');
    await page.reload();
    await draft().waitFor();
    expect(asked).toHaveLength(1);

    // Its guards ended with it.
    await draft().fill('Hello');
    await chooseNotes();
    await discard();
    await heading('Notes').waitFor();
    await page.reload();
    await heading('Notes').waitFor();
    expect(asked).toHaveLength(1);
  });

  it('goes without a question when somebody else signs in over it', async () => {
    const asked: string[] = [];

    page.on('dialog', (dialog: Dialog) => {
      asked.push(dialog.type());
      void dialog.accept();
    });

    await accounts.saveUser(`${login}-other`, 'Bob', 'other');
    await openDraft();
    await page.context().clearCookies();
    await page.getByRole('button', { name: 'Load' }).click();
    await page.getByText('Your session has ended.').waitFor();
    expect(await draft().inputValue()).toBe('Hello');

    await signIn(`${login}-other`, 'other');
    await page.getByRole('button', { name: 'Bob' }).waitFor();
    await draft().waitFor();
    expect(await draft().inputValue()).toBe('');
    expect(asked).toEqual([]);
  });
});

describe('The administration', { timeout: 30_000 }, () => {
  it('asks while the groups of an app are not saved', async () => {
    accounts.makeAdministrator(login);
    await page.goto('/administration/apps/notes');
    await page.getByRole('combobox', { name: 'Only for' }).click();

    // Chosen and taken back: nothing to lose.
    const administrators = page.getByRole('option', { name: 'Administrators' });

    await administrators.click();
    await administrators.click();
    await page.keyboard.press('Escape');
    await chooseApp('World clock');
    await heading('World clock').waitFor();

    await page.goto('/administration/apps/notes');
    await page.getByRole('combobox', { name: 'Only for' }).click();
    await administrators.click();
    await page.keyboard.press('Escape');
    await chooseNotes();
    await question().waitFor();
    await discard();
    await heading('Notes').waitFor();
    expect(errors).toEqual([]);
  });

  it('asks before another entry of its tree too, and stays on the page', async () => {
    const entry = (name: string) => page.locator('.configuration__tree').getByRole('button', { name, exact: true });
    const chosen = () => page.getByRole('button', { name: /^Remove/ });

    accounts.makeAdministrator(login);
    await page.goto('/administration/apps/world-clock');
    await heading('World clock').waitFor();
    await entry('Notes').click();
    await heading('Notes').waitFor();
    await page.getByRole('combobox', { name: 'Only for' }).click();
    await page.getByRole('option', { name: 'Administrators' }).click();
    await page.keyboard.press('Escape');

    await entry('World clock').click();
    await question().waitFor();
    await keep();
    await page.waitForURL('**/administration/apps/notes');
    await heading('Notes').waitFor();
    expect(await chosen().count()).toBe(1);

    await page.goBack();
    await question().waitFor();
    await keep();
    await page.waitForURL('**/administration/apps/notes');
    expect(await chosen().count()).toBe(1);

    await page.goBack();
    await discard();
    await heading('World clock').waitFor();
    expect(pathOf()).toBe('/administration/apps/world-clock');

    await entry('Notes').click();
    await heading('Notes').waitFor();
    expect(await chosen().count()).toBe(0);
    expect(await question().count()).toBe(0);
    expect(errors).toEqual([]);
  });

  it('asks before what is typed in a drawer is lost, not without changes', async () => {
    const name = () => page.getByRole('textbox', { name: /^Name/ });
    const newGroup = () => page.getByRole('button', { name: 'New group' }).click();

    accounts.makeAdministrator(login);
    await page.goto('/notes');
    await heading('Notes').waitFor();
    await page.evaluate(() => {
      history.pushState(null, '', '/administration/users/groups');
      dispatchEvent(new PopStateEvent('popstate'));
    });
    await newGroup();
    await name().waitFor();
    await page.keyboard.press('Escape');
    await name().waitFor({ state: 'detached' });

    await newGroup();
    await name().fill('Office');
    await page.getByRole('button', { name: 'Cancel' }).click();
    await page.getByText('Discard your changes?').waitFor();
    await keep();
    expect(await name().inputValue()).toBe('Office');

    await page.goBack();
    await question().waitFor();
    await keep();
    await page.waitForURL('**/administration/users/groups');
    expect(await name().inputValue()).toBe('Office');

    // Saved: nothing to ask any more.
    await page.getByRole('button', { name: 'Create' }).click();
    await page.getByText('Office', { exact: true }).waitFor();
    await page.goBack();
    await page.waitForURL('**/notes');
    expect(await question().count()).toBe(0);
    expect(errors).toEqual([]);
  });
});
