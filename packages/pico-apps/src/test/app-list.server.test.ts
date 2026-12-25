import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { installedAppsOf } from '../main/app-list.js';

const entry = {
  id: 'boards',
  title: { en: 'Boards' },
  description: { en: 'Meetings' },
  icon: '/apps/boards/icon.svg',
  module: '/apps/boards/index.js',
};

const idsOf = (list: unknown, takenIds: readonly string[] = []) => installedAppsOf(list, takenIds).map(({ id }) => id);

describe('installedAppsOf()', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('takes the valid entries', () => {
    expect(idsOf([entry, { ...entry, id: 'files-2' }])).toEqual(['boards', 'files-2']);
    expect(console.error).not.toHaveBeenCalled();
  });

  it.each([
    ['an id that is no path segment', { ...entry, id: 'My boards' }],
    ['an id of the shell\'s own paths', { ...entry, id: 'apps' }],
    ['a title without English', { ...entry, title: { de: 'Gremien' } }],
    ['no module', { ...entry, module: undefined }],
    ['permissions that are no list', { ...entry, permissions: 'publish' }],
    ['a permission without a label', { ...entry, permissions: [{ id: 'publish' }] }],
    ['no object', 'boards'],
  ])('leaves out an entry with %s, with an error', (_what, wrong) => {
    expect(idsOf([wrong, { ...entry, id: 'files' }])).toEqual(['files']);
    expect(console.error).toHaveBeenCalledOnce();
  });

  it('takes the permissions of an app', () => {
    const permissions = [{ id: 'publish', label: { en: 'Publish boards' } }];

    expect(installedAppsOf([{ ...entry, permissions }], [])).toMatchObject([{ id: 'boards', permissions }]);
  });

  it('leaves out an id that is taken', () => {
    expect(idsOf([entry, entry], ['notes'])).toEqual(['boards']);
    expect(idsOf([{ ...entry, id: 'notes' }], ['notes'])).toEqual([]);
  });

  it('is empty for what is no list', () => {
    expect(idsOf({ boards: entry })).toEqual([]);
  });

  it('takes the shell\'s own list', () => {
    const list = JSON.parse(readFileSync(join(import.meta.dirname, '../../public/apps.json'), 'utf8'));

    expect(idsOf(list)).toHaveLength(list.length);
  });
});
