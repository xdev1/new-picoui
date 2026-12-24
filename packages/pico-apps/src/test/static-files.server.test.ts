import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { fileResponse } from '../server/static-files.js';

let folder: string;

beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), 'pico-apps-'));
  mkdirSync(join(folder, 'client/assets'), { recursive: true });
  writeFileSync(join(folder, 'secret.json'), 'secret');
  writeFileSync(join(folder, 'client/index.html'), 'page');
  writeFileSync(join(folder, 'client/assets/a-1.js'), 'script');
});

afterAll(() => rmSync(folder, { recursive: true }));

const get = (path: string) => fileResponse(join(folder, 'client'), new Request(`http://localhost${path}`));

describe('fileResponse()', () => {
  it('gives a file with its type', async () => {
    const response = await get('/assets/a-1.js');

    expect(await response.text()).toBe('script');
    expect(response.headers.get('Content-Type')).toContain('text/javascript');
    expect(response.headers.get('Cache-Control')).toContain('immutable');
  });

  it.each(['/', '/notes/n1', '/%E0', '/%00.json'])('gives the shell\'s page for %s', async (path) => {
    expect(await (await get(path)).text()).toBe('page');
  });

  it.each(['/%2e%2e%2fsecret.json', '/..%2fsecret.json', '/assets/%2e%2e%2f%2e%2e%2fsecret.json'])(
    'gives nothing outside its folder: %s',
    async (path) => {
      expect(await (await get(path)).text()).not.toBe('secret');
    },
  );

  it('has a 404 for a file that is not there', async () => {
    expect((await get('/assets/gone.js')).status).toBe(404);
    expect((await get('/apps/gone/index.js')).status).toBe(404);
  });
});
