import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Browser, Page } from 'playwright';
import { chromium } from 'playwright';
import type { ViteDevServer } from 'vite';
import { createServer } from 'vite';
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest';

import { AccountStore } from '../server/account-store.js';

// The whole of pico:apps for a test file: the development server on a port and with data of its own, and before each
// test a page (`page`) of a new user who is signed in (`login`).
export {
  accounts,
  baseURL,
  browser,
  chooseSetting,
  errors,
  heading,
  login,
  openSettings,
  page,
  pathOf,
  savedNotes,
  signIn,
  signInButton,
  titlesOf,
};

const ROOT = join(import.meta.dirname, '../..');

let server: ViteDevServer;
let browser: Browser;
let page: Page;
let baseURL: string;
let errors: string[];
let dataFolder: string;
let accounts: AccountStore;
let userCount = 0;
// The login of the test's own user, whose password is the same.
let login: string;

beforeAll(async () => {
  dataFolder = mkdtempSync(join(tmpdir(), 'pico-apps-'));
  process.env['PICO_APPS_DATA'] = dataFolder;
  accounts = new AccountStore(dataFolder);

  // A port and a cache of its own, so a running `npm run apps` is left alone.
  server = await createServer({
    root: ROOT,
    configFile: join(ROOT, 'vite.config.ts'),
    cacheDir: join(ROOT, `node_modules/.vite-test/${process.env['VITEST_POOL_ID']}`),
    logLevel: 'error',
    server: { port: 0 },
  });
  await server.listen();
  baseURL = server.resolvedUrls!.local[0]!;
  browser = await chromium.launch();

  // The first visit makes the server bundle the dependencies, which may load the page anew.
  const warmUp = await browser.newPage({ baseURL });

  await warmUp.request.post('/api/session', { data: { login: 'ada', password: 'ada' } });
  await warmUp.goto('/notes');
  await warmUp.getByRole('button', { name: 'New note' }).waitFor();
  await warmUp.close();
}, 60_000);

afterAll(async () => {
  await browser?.close();
  await server?.close();
  accounts?.close();
  delete process.env['PICO_APPS_DATA'];
  rmSync(dataFolder, { recursive: true });
});

beforeEach(async () => {
  login = `user${++userCount}`;
  await accounts.saveUser(login, 'Ada Lovelace', login);
  page = await browser.newPage({ baseURL, locale: 'en-US' });
  page.setDefaultTimeout(4000);
  errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.request.post('/api/session', { data: { login, password: login } });
});

afterEach(async () => {
  await page.close();
});

const heading = (name: string) => page.getByRole('heading', { name, exact: true });
const pathOf = () => new URL(page.url()).pathname;

const signInButton = () => page.getByRole('button', { name: 'Sign in' });

async function signIn(name: string, password = name): Promise<void> {
  await page.getByLabel('User name').fill(name);
  await page.locator('ui-password-field input').fill(password);
  await signInButton().click();
}

const savedNotes = async () => await (await page.request.get('/api/notes')).json() as readonly { title: string }[];
const titlesOf = async () => (await savedNotes()).map(({ title }) => title);

// Opens a page of the settings' "Appearance" by the gear.
async function openSettings(entry: 'Look' | 'Language'): Promise<void> {
  // The first: in the settings their title is such a button too.
  await page.getByRole('button', { name: /^(Settings|Einstellungen)$/ }).first().click();
  await page.locator('.configuration__tree').getByRole('button', { name: entry, exact: true }).click();
  await heading(entry).waitFor();
}

// Chooses there in a select field.
async function chooseSetting(entry: 'Look' | 'Language', field: string, option: string): Promise<void> {
  await openSettings(entry);
  await page.getByRole('combobox', { name: field }).click();
  await page.getByRole('option', { name: option }).click();
}
