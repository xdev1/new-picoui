import { beforeEach, describe, expect, it } from 'vitest';

import { localSavedFilters } from '../../main/index.js';

const shared = { id: 's1', name: 'Theirs', filters: { name: 'x' }, shared: true, owner: 'Bob' };

describe('the saved filters in the browser', () => {
  beforeEach(() => localStorage.clear());

  it('gives the others\' filters, then the user\'s own, per list', async () => {
    const store = localSavedFilters('test', { people: [shared] });

    await store.save('people', 'Mine', { name: 'y' }, false);

    expect((await store.list('people')).map((each) => each.name)).toEqual(['Theirs', 'Mine']);
    expect(await store.list('boards')).toEqual([]);
    // Another store on the same storage has them too.
    expect(await localSavedFilters('test').list('people')).toMatchObject([{ name: 'Mine', filters: { name: 'y' } }]);
  });

  it('replaces one of the same name, shares and removes', async () => {
    const store = localSavedFilters('test');

    await store.save('people', 'Mine', { name: 'y' }, false);
    await store.save('people', 'Mine', { name: 'z' }, false);

    const [mine, ...rest] = await store.list('people');

    expect(rest).toEqual([]);
    expect(mine?.filters).toEqual({ name: 'z' });

    await store.setShared?.('people', mine?.id ?? '', true);
    expect((await store.list('people'))[0]?.shared).toBe(true);

    await store.remove('people', mine?.id ?? '');
    expect(await store.list('people')).toEqual([]);
  });
});
