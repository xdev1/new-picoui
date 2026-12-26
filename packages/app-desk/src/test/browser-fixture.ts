import { join } from 'node:path';
import type { Browser, Locator, Page } from 'playwright';
import { chromium } from 'playwright';
import type { ViteDevServer } from 'vite';
import { createServer } from 'vite';
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest';

// The whole of App Desk for a test file: the development server on a port of its own, on the backend in the
// page's memory, and before each test a page (`page`). Each page is a made-up instance of its own (two
// workspaces, `acme` with every app; its operator signed in), so no test sees what another one changed.
export { button, chooseInMenu, errors, heading, open, page, pathOf, signIn };

const ROOT = join(import.meta.dirname, '../..');

let server: ViteDevServer;
let browser: Browser;
let page: Page;
let errors: string[];

beforeAll(async () => {
  // The adapter the page gets (`src/main/backend.ts`): no server, no database.
  process.env['VITE_BACKEND'] = 'in-memory';

  // A port and a cache of its own, so a running `npm run desk` is left alone.
  server = await createServer({
    root: ROOT,
    configFile: join(ROOT, 'vite.config.ts'),
    cacheDir: join(ROOT, `node_modules/.vite-test/${process.env['VITEST_POOL_ID']}`),
    logLevel: 'error',
    server: { port: 0 },
  });
  await server.listen();
  browser = await chromium.launch();

  // The first visit makes the server bundle the dependencies, which may load the page anew.
  const warmUp = await browser.newPage({ baseURL: server.resolvedUrls!.local[0]! });

  await warmUp.goto('/acme');
  await warmUp.getByRole('heading', { name: 'Dashboard' }).waitFor({ timeout: 60_000 });
  await warmUp.close();
}, 90_000);

afterAll(async () => {
  await browser?.close();
  await server?.close();
  delete process.env['VITE_BACKEND'];
});

beforeEach(async () => {
  page = await browser.newPage({
    baseURL: server.resolvedUrls!.local[0]!,
    locale: 'en-US',
    timezoneId: 'Europe/Berlin',
  });
  page.setDefaultTimeout(5000);
  errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
});

afterEach(async () => {
  await page.close();
});

const heading = (name: string): Locator => page.getByRole('heading', { name, exact: true });
const button = (name: string | RegExp): Locator => page.getByRole('button', { name, exact: true });
const pathOf = (): string => new URL(page.url()).pathname;

/** Opens a path of the shell in a new instance, and waits for a heading there. */
async function open(path: string, title: string): Promise<void> {
  await page.goto(path);
  await heading(title).first().waitFor();
}

/** Chooses an entry in the menu of one of the top bar's buttons. */
async function chooseInMenu(menu: string | RegExp, entry: string): Promise<void> {
  await button(menu).click();
  await page.getByRole('menuitem', { name: entry, exact: true }).click();
}

async function signIn(email: string, password: string): Promise<void> {
  await page.getByRole('textbox', { name: 'Email' }).fill(email);
  await page.locator('ui-password-field input').fill(password);
  await button('Sign in').click();
}
