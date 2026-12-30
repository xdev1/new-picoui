import { inMemoryProvider, seed } from 'domain-spec';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { agendaItem, board, domain, membership, organization, person } from '../../../../domain-spec/src/test/model.js';
import type { DataCache, Watch } from '../../main/data/data-cache.js';
import { createDataCache } from '../../main/data/data-cache.js';
import { changesOf } from '../../main/data/data-changes.js';
import type { DataQuery } from '../../main/data/queries.js';
import { listQuery, ownQuery, recordQuery } from '../../main/data/queries.js';
import { watchRelationOptions } from '../../main/list/relation-options.js';
import { createRowSource, findRequests } from '../../main/list/row-source.js';

let cache: DataCache;
let ends: (() => void)[] = [];

beforeEach(() => {
  cache = createDataCache(domain);
});

afterEach(() => {
  ends.forEach((end) => end());
  ends = [];
});

const follow = (watch: Watch<unknown>, listener: () => void = () => {}) => {
  const end = watch.subscribe(listener);

  ends.push(end);

  return end;
};

const provider = () =>
  inMemoryProvider(domain, {
    seed: [
      seed(organization, [{ id: 'o1', name: 'Acme' }, { id: 'o2', name: 'Globex' }]),
      seed(person, [{ id: 'p1', name: 'Ada', email: 'ada@example.com', organization: 'o1' }]),
      seed(board, [{ id: 'b1', name: 'Finance' }]),
    ],
  });

const numbers = (load: DataQuery<number>['load'], ...key: readonly unknown[]): DataQuery<number> => ({
  key: ['board', ...key],
  load,
});

describe('a watch', () => {
  it('loads when it is subscribed to, and its state is the same object until it changes', async () => {
    const load = vi.fn(async () => 1);
    const watch = cache.watch(numbers(load));

    expect(watch.state()).toEqual({ data: undefined, isPending: true, error: null });
    expect(watch.state()).toBe(watch.state());
    expect(load).not.toHaveBeenCalled();

    const listener = vi.fn();

    follow(watch, listener);
    await vi.waitFor(() => expect(watch.state().data).toBe(1));

    expect(watch.state()).toBe(watch.state());
    expect(listener).toHaveBeenCalled();
  });

  it('shares a load and what it gave', async () => {
    const load = vi.fn(async () => 1);
    const first = cache.watch(numbers(load));

    follow(first);
    follow(cache.watch(numbers(load)));
    await vi.waitFor(() => expect(first.state().data).toBe(1));

    expect(cache.watch(numbers(load)).state().data).toBe(1);
    expect(await cache.load(numbers(load))).toBe(1);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('cancels a load nobody waits for', () => {
    let given: AbortSignal | undefined;
    const end = follow(cache.watch(numbers((signal) => {
      given = signal;

      return new Promise(() => {});
    })));

    expect(given?.aborted).toBe(false);
    end();
    expect(given?.aborted).toBe(true);
  });

  it('says why a load failed, tried once where the query says so', async () => {
    const error = new Error('gone');
    const load = vi.fn(async () => {
      throw error;
    });
    const watch = cache.watch({ ...numbers(load), once: true });

    follow(watch);
    await vi.waitFor(() => expect(watch.state()).toEqual({ data: undefined, isPending: false, error }));

    expect(load).toHaveBeenCalledTimes(1);
  });

  it('takes the answer of the load after a change, not a late one from before', async () => {
    const answers: ((value: number) => void)[] = [];
    const watch = cache.watch(numbers(() => new Promise((resolve) => answers.push(resolve))));

    follow(watch);
    answers[0]?.(1);
    await vi.waitFor(() => expect(watch.state().data).toBe(1));

    void cache.refresh([board]);
    void cache.refresh([board]);
    await vi.waitFor(() => expect(answers).toHaveLength(3));
    answers[2]?.(3);
    answers[1]?.(2);

    await vi.waitFor(() => expect(watch.state().data).toBe(3));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(watch.state().data).toBe(3);
  });
});

describe('a change', () => {
  it('loads again the entity, what is related to it, and the own data that depends on it', async () => {
    const data = provider();
    const finds = vi.spyOn(data, 'find');
    const own = vi.fn(async () => 'own');
    const other = vi.fn(async () => 'other');
    const acme = cache.watch(recordQuery(data, organization, 'o1'));

    follow(acme);
    follow(cache.watch(listQuery(data, person, {})));
    follow(cache.watch(listQuery(data, agendaItem, {})));
    follow(cache.watch(ownQuery(data, ['a'], own, [organization])));
    follow(cache.watch(ownQuery(data, ['organization'], other, [membership])));
    await vi.waitFor(() => expect(acme.state().data?.name).toBe('Acme'));
    await vi.waitFor(() => expect(own).toHaveBeenCalledTimes(1));
    finds.mockClear();

    await changesOf(data, cache).update(
      organization,
      'o1',
      { name: 'Acme Ltd.', address: {} },
      acme.state().data?.version ?? '',
    );

    expect(acme.state().data?.name).toBe('Acme Ltd.');
    expect(finds.mock.calls.map(([entity]) => entity.name)).toEqual(['person']);
    expect(own).toHaveBeenCalledTimes(2);
    expect(other).toHaveBeenCalledTimes(1);
  });
});

describe('a table\'s source', () => {
  const query = { page: 1, pageSize: 10, search: '', filters: {} };

  it('gives the rows of a query, and tells once a change made them old', async () => {
    const data = provider();
    const source = createRowSource(cache, () => findRequests(data, organization, {}));
    const listener = vi.fn();

    ends.push(source.onChange(listener));

    const page = await source.load(
      { ...query, sort: { key: 'name', direction: 'desc' } },
      new AbortController().signal,
    );

    expect(page.rows.map((row) => row['name'])).toEqual(['Globex', 'Acme']);
    expect(page.total).toBe(2);

    await cache.refresh([agendaItem]);
    expect(listener).not.toHaveBeenCalled();

    await changesOf(data, cache).remove(organization, ['o2']);
    expect(listener).toHaveBeenCalledTimes(1);
    expect((await source.load(query, new AbortController().signal)).total).toBe(1);
  });

  it('ends the waiting of a table that no longer wants the page', async () => {
    const data = provider();
    const source = createRowSource(cache, () => findRequests(data, organization, {}));
    const controller = new AbortController();
    const page = source.load(query, controller.signal);

    controller.abort();
    await expect(page).rejects.toBe(controller.signal.reason);
  });
});

it('gives a relation\'s records as options, the same object while they are the same', async () => {
  const data = provider();
  const watch = watchRelationOptions(cache, data, person, ['name', 'organization']);

  follow(watch);
  expect(watch.state()).toEqual({});
  await vi.waitFor(() =>
    expect(watch.state()).toEqual({
      organization: [{ value: 'o1', label: 'Acme' }, { value: 'o2', label: 'Globex' }],
    })
  );

  const options = watch.state();

  await cache.refresh([organization]);
  expect(watch.state()).toBe(options);
});
