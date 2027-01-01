import { describe, expect, it } from 'vitest';

import type { Store, StoredRow } from '../../main/engine/index.js';
import { connect, drop, memoryFiles, rename, storeContract } from '../../main/engine/index.js';
import { postgresStore, upgradePostgres } from '../../main/postgres/index.js';
import { board, domain, meeting, organization } from '../board-manager.js';
import { admin, engine, times } from '../engine/board-manager-engine.js';
import { later, sooner } from '../engine/upgrade-domains.js';
import { databaseUrl, newSchema, owner, pool } from './postgres-database.js';

const row = (id: string, values: StoredRow['values']): StoredRow => ({ id, version: 'v1', position: 0, values });
const all = async (store: Store, entity: string) =>
  (await store.read((reader) => reader.rows({ entity }))).rows.map((each) => each.row);

it('has no tenant without a name', () => {
  for (const tenant of ['', 'a\0', 'Acme', undefined as never]) {
    expect(() => postgresStore(owner, domain.model, { tenant })).toThrow(RangeError);
  }
});

describe.skipIf(databaseUrl === undefined)('a store in PostgreSQL', () => {
  const installed = async () => {
    const schema = await newSchema();

    await upgradePostgres(owner, sooner, { schema });

    return { schema, storeOf: (tenant: string) => postgresStore(owner, sooner.model, { tenant, schema }) };
  };

  it('keeps the contract', async () => {
    await storeContract(async (contract) => {
      const schema = await newSchema();

      await upgradePostgres(owner, contract, { schema });

      return (tenant) => postgresStore(owner, contract.model, { tenant, schema });
    });
  });

  it('runs an engine for each tenant', async () => {
    const schema = await newSchema();

    await upgradePostgres(owner, domain, { schema });

    const dataOf = (tenant: string) =>
      connect(engine, {
        store: postgresStore(owner, domain.model, { tenant, schema }),
        files: memoryFiles(),
        ...times,
      }).dataFor(admin);
    const [acme, zeta] = [dataOf('acme'), dataOf('zeta')];
    const made = await acme.create(board, { name: 'Supervisory board' });

    expect(made.ok).toBe(true);
    // A unique name is so within its tenant.
    expect(await acme.create(organization, { name: 'Häuser' })).toMatchObject({ ok: true });
    expect(await acme.create(organization, { name: 'HAUSER' })).toMatchObject({ error: { kind: 'invalid' } });
    expect(await zeta.create(organization, { name: 'Häuser' })).toMatchObject({ ok: true });

    const id = made.ok ? made.value.id : (undefined as never);
    const start = Temporal.PlainDateTime.from('2027-04-01T09:00');

    expect(await zeta.get(board, id)).toBeUndefined();
    expect(await zeta.update(board, id, { name: 'Theirs' })).toMatchObject({ error: { kind: 'notFound' } });
    expect(await zeta.remove(board, [id])).toMatchObject({ ok: false });
    expect((await zeta.create(meeting, { board: id, title: 'In theirs', start })).ok).toBe(false);
    expect((await acme.find(board)).total).toBe(1);
  });

  it('is held back by the policies where a statement names no tenant', async () => {
    const { schema, storeOf } = await installed();

    await storeOf('acme').transaction((tx) => tx.put('task', [row('t1', { title: 'One' })]));
    await storeOf('zeta').transaction((tx) => tx.put('task', [row('t1', { title: 'Two' })]));

    const client = await owner.connect();
    const count = async () => (await client.query(`select id from ${schema}.task`)).rowCount;

    try {
      expect(await count()).toBe(0);
      await client.query('begin; select set_config(\'app.tenant_id\', \'acme\', true)');
      expect(await count()).toBe(1);
      expect((await client.query(`delete from ${schema}.task where tenant_id = 'zeta'`)).rowCount).toBe(0);
      await expect(client.query(`update ${schema}.task set tenant_id = 'zeta'`)).rejects.toThrow('row-level security');
      await client.query('rollback');
      expect(await count()).toBe(0);
    } finally {
      client.release();
    }

    expect((await pool.query(`select from ${schema}.task`)).rowCount).toBe(2);
  });

  it('finds the rows of a relation by its index, under the policies', async () => {
    const { schema, storeOf } = await installed();
    const rows = Array.from({ length: 3000 }, (_, index) => row(`t${index}`, { title: 'T', place: `p${index}` }));

    await storeOf('acme').transaction((tx) => tx.put('task', rows));
    await pool.query(`analyze ${schema}.task`);

    const client = await owner.connect();

    try {
      await client.query('begin; select set_config(\'app.tenant_id\', \'acme\', true)');

      const { rows: plan } = await client.query(
        `explain select id from ${schema}.task where tenant_id = 'acme' and ref_place = any ('{p7}'::text[])`,
      );

      expect(JSON.stringify(plan)).toContain('task_ref_place');
      await client.query('rollback');
    } finally {
      client.release();
    }
  });

  it('keeps what JSON in PostgreSQL has no place for', async () => {
    const { storeOf } = await installed();
    const store = storeOf('acme');

    await store.transaction((tx) => tx.put('task', [row('t1', { title: 'a\0b\uD800c \\u0000', topic: '\u0301' })]));

    expect((await all(store, 'task'))[0]?.values).toEqual({ title: 'a\uFFFDb\uFFFDc \\u0000', topic: '\u0301' });
  });

  it('ends a transaction whose function caught a failed statement', async () => {
    const { storeOf } = await installed();
    const store = storeOf('acme');

    const ended = store.transaction(async (tx) => {
      await tx.put('task', [row('t1', { title: 'One' })]);
      await tx.put('task', [{ ...row('t2', {}), version: null as never }]).catch(() => {});
    });

    await expect(ended).rejects.toThrow('not-null');
    expect(await all(store, 'task')).toEqual([]);
  });

  it('takes no statement after its end', async () => {
    const { storeOf } = await installed();
    const late = await storeOf('acme').transaction(async (tx) => ({ put: () => tx.put('task', [row('t1', {})]) }));

    await expect(late.put()).rejects.toThrow('The transaction is over');
  });

  it('runs the transactions of a tenant one after the other, those of two beside each other', async () => {
    const { schema, storeOf } = await installed();
    // As two servers have them: each with a pool of its own.
    const [here, there] = [storeOf('acme'), postgresStore(pool, sooner.model, { tenant: 'acme', schema })];
    const { promise, resolve } = Promise.withResolvers<void>();
    const started = Promise.withResolvers<void>();
    const order: string[] = [];

    const first = here.transaction(async (tx) => {
      started.resolve();
      await tx.rows({ entity: 'task' });
      await promise;
      await tx.put('task', [row('t1', {})]);
      order.push('first');
    });

    await started.promise;

    const others = [here, there].map((store, index) =>
      store.transaction(async (tx) => {
        order.push('other');
        expect((await tx.rows({ entity: 'task' })).rows.length).toBeGreaterThan(0);
        await tx.put('task', [row(`o${index}`, {})]);
      })
    );

    await storeOf('zeta').transaction((tx) => tx.put('task', [row('t1', {})]));
    order.push('zeta');
    resolve();
    await Promise.all([first, ...others]);

    expect(order).toEqual(['zeta', 'first', 'other', 'other']);
    expect(await all(here, 'task')).toHaveLength(3);
  });

  it('has no conflict between tenants', async () => {
    const { storeOf } = await installed();

    await Promise.all(Array.from({ length: 8 }, async (_, index) => {
      const store = storeOf(`tenant-${index}`);

      for (let id = 0; id < 10; id += 1) {
        await store.transaction(async (tx) => {
          const { rows } = await tx.rows({ entity: 'task' });

          await tx.put('task', [row(`t${rows.length}`, {})]);
        });
      }

      expect(await all(store, 'task')).toHaveLength(10);
    }));
  });
});

describe.skipIf(databaseUrl === undefined)('the upgrade of a database', () => {
  const steps = [
    rename('task', 'todo'),
    rename('todo.topic', 'subject'),
    drop('todo.room'),
    drop('todo.place'),
    drop('place'),
  ];

  it('keeps the rows of every tenant', async () => {
    const schema = await newSchema();
    const before = (tenant: string) => postgresStore(owner, sooner.model, { tenant, schema });
    const after = (tenant: string) => postgresStore(owner, later.model, { tenant, schema });

    await upgradePostgres(owner, sooner, { schema });

    for (const tenant of ['acme', 'zeta']) {
      await before(tenant).transaction((tx) =>
        tx.put('task', [row('t1', { title: tenant, topic: 'Häuser', room: '1', place: 'p1' }), row('t2', {})])
      );
    }

    await expect(upgradePostgres(owner, later, { schema })).rejects.toThrow('The entity "task" is installed');
    expect(await all(before('acme'), 'task')).toHaveLength(2);

    // Twice at once, and again: the domain is there then.
    await Promise.all([1, 2].map(() => upgradePostgres(owner, later, { schema, steps })));
    await upgradePostgres(owner, later, { schema, steps });

    for (const tenant of ['acme', 'zeta']) {
      expect(await all(after(tenant), 'todo')).toEqual([
        row('t1', { title: tenant, subject: 'Häuser' }),
        row('t2', {}),
      ]);

      const subject = { kind: 'field', path: ['subject'], type: 'text', many: false } as const;
      const found = await after(tenant).read((reader) =>
        reader.rows({
          entity: 'todo',
          where: {
            kind: 'compare',
            value: subject,
            operator: 'equals',
            with: { kind: 'constant', values: ['HAUSER'] },
          },
        })
      );

      expect(found.rows).toHaveLength(1);
      await after(tenant).transaction((tx) => tx.put('label', [row('l1', { name: 'L', todo: 't1' })]));
    }

    // The renamed table is held back as before.
    expect((await owner.query(`select from ${schema}.todo`)).rowCount).toBe(0);
  });

  it('changes the order of the texts', async () => {
    const schema = await newSchema();
    const store = postgresStore(owner, sooner.model, { tenant: 'acme', schema });
    const title = { kind: 'field', path: ['title'], type: 'text', many: false } as const;
    const sorted = async () =>
      (await store.read((reader) => reader.rows({ entity: 'task', sort: [{ value: title, direction: 'asc' }] }))).rows
        .map((each) => each.row.id).join(' ');

    await upgradePostgres(owner, sooner, { schema });
    await store.transaction((tx) => tx.put('task', [row('ö', { title: 'ö' }), row('z', { title: 'z' })]));
    expect(await sorted()).toBe('ö z');
    await upgradePostgres(owner, sooner, { schema, locale: 'sv' });
    expect(await sorted()).toBe('z ö');
  });
});
