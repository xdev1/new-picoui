import { execFileSync } from 'node:child_process';
import { createClient } from '@supabase/supabase-js';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Model } from '../main/api/index.js';
import { backendOf as backendWith } from '../main/engine/connect.js';
import { DataError, defineEngine, drop, engineFor, rename, storeContract } from '../main/engine/index.js';
import { defineDomain, defineModel, entity, password as hidden, id, text } from '../main/index.js';
import { supabaseFiles, supabaseStore, supabaseUpgrade } from '../main/supabase/index.js';
import { supabasePolicies } from '../main/supabase/policies.js';
import { supabaseSchema } from '../main/supabase/schema.js';
import { domainToJson } from '../main/wire/index.js';
import {
  agendaItem,
  BoardId,
  board,
  domain,
  MeetingId,
  meeting,
  membership,
  organization,
  person,
} from './board-manager.js';
import { admin, anna, backendOf, ben, engine, seeds } from './engine/board-manager-engine.js';
import { later, laterEngine, sooner, soonerEngine } from './engine/upgrade-domains.js';

// A running instance, named by the environment; without one, only the SQL is checked.
//   DSPEC_SUPABASE_URL, DSPEC_SUPABASE_KEY: the instance and its public key.
//   DSPEC_SUPABASE_EMAIL, DSPEC_SUPABASE_PASSWORD: a user to log in as.
//   DSPEC_SUPABASE_PSQL: the command that runs SQL from its input as the database's owner.
const { DSPEC_SUPABASE_URL: url, DSPEC_SUPABASE_KEY: key, DSPEC_SUPABASE_PSQL: psql } = process.env;
const { DSPEC_SUPABASE_EMAIL: email, DSPEC_SUPABASE_PASSWORD: password } = process.env;
const isLive = url !== undefined && key !== undefined && psql !== undefined;

const prefix = 'dspectest_';
const bucket = 'dspectest_files';
const options = { prefix, bucket };

describe('the SQL of a model', () => {
  const sql = supabaseSchema(domain.model, options);

  it('has a table per entity, a column per field the database is asked by', () => {
    expect(sql).toContain('create table if not exists "dspectest_agenda_item" (');
    expect(sql).toMatch(/"dspectest_meeting" \([^;]*\n {2}_rest jsonb not null default '\{\}'\n\);/);
    expect(sql).toContain('alter table "dspectest_meeting" add column if not exists "title" text;');
    expect(sql).toContain('alter table "dspectest_meeting" add column if not exists "start" timestamp;');
    expect(sql).toContain('create index if not exists "dspectest_meeting_board" on "dspectest_meeting" using btree');
  });

  it('has what a table refuses itself: an empty required field, a double, a missing target', () => {
    expect(sql).toContain(
      'alter table "dspectest_meeting" add constraint "dspectest_meeting__ds_required_title"'
        + ' check ("title" is not null) not valid;',
    );
    expect(sql).toContain(
      'alter table "dspectest_meeting" add constraint "dspectest_meeting__ds_target_board" foreign key ("board")'
        + ' references "dspectest_board" (id) deferrable initially deferred not valid;',
    );
    expect(sql).toContain(
      'create unique index if not exists "dspectest_organization__ds_unique_name" on "dspectest_organization" ("name");',
    );
    expect(sql).toContain(
      'create unique index if not exists "dspectest_membership__ds_unique_board_person"'
        + ' on "dspectest_membership" ("board", "person");',
    );
  });

  it('has no column for a computed field', () => {
    expect(sql).not.toContain('"items"');
  });

  it('takes no prefix that is no name', () => {
    expect(() => supabaseSchema(domain.model, { prefix: 'a"b' })).toThrow('A prefix has small letters');
  });
});

// Who asks, told by headers of the request: for these tests only, as anybody may send them.
const header = (name: string) => `current_setting('request.headers', true)::json ->> '${name}'`;
const policiesUser = {
  id: header('x-dspectest-user'),
  isAdmin: { sql: `coalesce(${header('x-dspectest-admin')}, '') = 'yes'`, values: [true, false] },
};
const policies = supabasePolicies(engine, { prefix, user: policiesUser });

describe('the policies of an engine', () => {
  it('say a right with its conditions, for every user its function decides by', () => {
    expect(policies.sql).toContain(
      'create policy "read" on "dspectest_meeting" for select to authenticated using ('
        + `((coalesce(${header('x-dspectest-admin')}, '') = 'yes') or `,
    );
    expect(policies.sql).toMatch(
      /"read" on "dspectest_meeting"[^;]*exists \(select 1 from "dspectest_membership" e\d+ where \(coalesce\(e\d+\."board" = "dspectest_meeting"\."board", false\)/,
    );
    expect(policies.sql).toContain(
      'create policy "read" on "dspectest_board" for select to authenticated using (true);',
    );
  });

  it('give the rows of a record the rights of that record', () => {
    expect(policies.sql).toMatch(
      /"read" on "dspectest_agenda_item" for select to authenticated using \(exists \(select 1 from "dspectest_meeting" p\d+ where p\d+\.id = "dspectest_agenda_item"\."meeting"\)\);/,
    );
  });

  it('name what the database does not guard', () => {
    expect(policies.open).toEqual([
      'meeting: who may run "cancel"',
      'meeting: who may run "markHeld"',
      'meeting: who may run "approveMinutes"',
    ]);
  });

  it('leave a right open that SQL cannot say, and name it', () => {
    const { allow } = engineFor<typeof domain, { id: string }>();
    const own = defineEngine({
      domain,
      access: [allow(meeting, { read: () => ({ items: { min: 1 } }), write: ({ user }) => ({ title: user.id }) })],
      handlers: engine.handlers.values().toArray() as never,
    });
    const { sql, open } = supabasePolicies(own, { prefix, user: { id: 'auth.uid()::text' } });

    expect(open).toContain('meeting: who may read it ("meeting.items" has no column)');
    expect(sql).toContain('create policy "read" on "dspectest_meeting" for select to authenticated using (true);');
    expect(sql).toContain(
      'for delete to authenticated using (coalesce("dspectest_meeting"."title" = (auth.uid()::text), false));',
    );
    expect(sql).toContain('create policy "read" on "dspectest_board" for select to authenticated using (false);');
  });
});

const steps = [
  rename('task', 'todo'),
  drop('place'),
  rename('todo.topic', 'subject'),
  drop('todo.room'),
  drop('todo.place'),
];
const laterUser = { id: header('x-dspectest-user') };

describe('the SQL of an upgrade', () => {
  it('installs a domain where nothing is: its tables, its policies, and the domain itself', () => {
    const { sql, refused, open } = supabaseUpgrade(engine, { ...options, user: policiesUser });

    expect(refused).toEqual([]);
    expect(open).toEqual(policies.open);
    expect(sql).toContain('create table if not exists "dspectest__installed" (');
    expect(sql).toContain('if (select domain from "dspectest__installed") is distinct from null then');
    expect(sql).toContain('create table if not exists "dspectest_meeting" (');
    expect(sql).toContain(policies.sql.trimEnd());
    expect(sql).toContain('insert into "dspectest__installed" (id, domain) values (true, \'{"timeZone":');
    expect(sql).not.toContain('-- What changed.');
    expect(sql.endsWith('notify pgrst, \'reload schema\';\n')).toBe(true);
  });

  it('leaves the rights to the engine without a user, and says so', () => {
    const { sql, open } = supabaseUpgrade(engine, options);

    expect(open).toEqual(['Every table: who is logged in reads and changes all of its rows (no `user` is given).']);
    expect(sql).toContain('create policy "the logged in" on "dspectest_meeting"');
    expect(sql).not.toContain('create policy "read"');
  });

  it('has no SQL while something is refused', () => {
    const { sql, refused } = supabaseUpgrade(laterEngine, { prefix, installed: domainToJson(sooner) });

    expect(sql).toBe('');
    expect(refused).toHaveLength(2);
  });

  it('changes what is installed by the steps, then adds what is new', () => {
    const installed = domainToJson(sooner);
    const { sql, refused } = supabaseUpgrade(laterEngine, { prefix, installed, steps, user: laterUser });
    const changed = sql.slice(sql.indexOf('-- What changed.'), sql.indexOf('-- todo'));

    expect(refused).toEqual([]);
    expect(sql).toContain(`is distinct from '${JSON.stringify(installed)}'::jsonb then`);
    expect(changed.trim().split('\n')).toEqual([
      '-- What changed.',
      'drop index if exists "dspectest_task_place";',
      'alter table "dspectest_task" rename to "dspectest_todo";',
      'drop table if exists "dspectest_place" cascade;',
      'alter table "dspectest_todo" drop column if exists "room";',
      'alter table "dspectest_todo" drop column if exists "place";',
      'alter table "dspectest_todo" rename column "topic" to "subject";',
    ]);
    expect(sql).toContain('alter table "dspectest_todo" add column if not exists "points" double precision;');
    expect(sql).toContain('create table if not exists "dspectest_label" (');
  });
});

it('moves a field\'s values where it has a column now, or no longer', () => {
  const ThingId = id('thing');
  const [fields, other] = [{ code: text(), secret: hidden() }, { code: hidden(), secret: text() }];
  const was = defineDomain({ model: defineModel([entity(ThingId, { fields })]), timeZone: 'UTC' });
  const is = defineDomain({ model: defineModel([entity(ThingId, { fields: other })]), timeZone: 'UTC' });
  const { sql } = supabaseUpgrade(defineEngine({ domain: is, access: [] }), { prefix, installed: domainToJson(was) });

  expect(sql).toContain(
    'update "dspectest_thing" set _rest = _rest || jsonb_build_object(\'code\', to_jsonb("code")) where "code" is not null;\n'
      + 'alter table "dspectest_thing" drop column "code";\n'
      + 'alter table "dspectest_thing" add column if not exists "secret" text;\n'
      + 'update "dspectest_thing" set "secret" = (_rest ->> \'secret\')::text, _rest = _rest - \'secret\' where _rest ? \'secret\';',
  );
});

describe.skipIf(!isLive)('a store in Supabase', { timeout: 120_000 }, () => {
  // A skipped group's function still runs: an address of no instance then.
  const client = createClient(url ?? 'http://127.0.0.1', key ?? 'none', { auth: { persistSession: false } });
  const [command = '', ...args] = (psql ?? '').split(' ');
  const run = (sql: string) => execFileSync(command, args, { input: sql, stdio: ['pipe', 'pipe', 'pipe'] });

  const dropSql = (model: Model) =>
    [
      ...[
        ...Object.keys(model.entities).map((each) => each.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)),
        '_files',
        '_installed',
      ]
        .map((each) => `drop table if exists "${prefix}${each}" cascade;`),
      `drop function if exists "${prefix}_rows"(text, jsonb), "${prefix}_count"(text, jsonb), "${prefix}_apply"(jsonb);`,
      `drop function if exists "${prefix}_where"(jsonb), "${prefix}_key"(text, text, jsonb);`,
      `drop collation if exists "${prefix}_text";`,
      `drop policy if exists "${bucket} for the logged in" on storage.objects;`,
    ].join('\n');

  // New tables, empty; the API knows them a moment later.
  async function make(model: Model, more = '') {
    // In one transaction: the API reads the database again with each change, and would see the tables gone.
    run(`begin;\n${dropSql(model)}\n${supabaseSchema(model, options)}\n${more}\ncommit;`);

    for (let tries = 0; tries < 100; tries += 1) {
      const [first = ''] = Object.keys(model.entities);
      const asked = await client.rpc(`${prefix}_count`, { entity: first, query: {} });
      const applied = await client.rpc(`${prefix}_apply`, { writes: [] });
      const files = await client.from(`${prefix}_files`).select('id').limit(1);

      if (asked.error === null && applied.error === null && files.error === null) {
        return supabaseStore(client, model, options);
      }

      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    throw new Error('The API does not know the new tables.');
  }

  beforeAll(async () => {
    if (email !== undefined && password !== undefined) {
      const { error } = await client.auth.signInWithPassword({ email, password });

      expect(error).toBeNull();
    }
  });

  afterAll(async () => {
    const { data } = await client.storage.from(bucket).list();

    await client.storage.from(bucket).remove((data ?? []).map((each) => each.name));
    // The empty bucket goes by SQL, which storage allows with this setting only.
    run([
      dropSql(domain.model),
      `drop table if exists "${prefix}thing", "${prefix}task", "${prefix}todo", "${prefix}place", "${prefix}label" cascade;`,
      'begin;',
      'set local storage.allow_delete_query = \'true\';',
      `delete from storage.buckets where id = '${bucket}';`,
      'commit;',
      'notify pgrst, \'reload schema\';',
    ].join('\n'));
  });

  beforeEach(() => {
    vi.spyOn(Temporal.Now, 'plainDateISO').mockReturnValue(Temporal.PlainDate.from('2027-01-10'));
  });

  afterEach(() => vi.restoreAllMocks());

  const b1 = BoardId.of('b1');
  const m1 = MeetingId.of('m1');
  const texts = (value: unknown) => JSON.parse(JSON.stringify(value));
  const files = () => supabaseFiles(client, options);
  const boardManager = async () => backendWith(engine, { store: await make(domain.model), files: files() }, seeds);

  it('keeps the contract', async () => {
    await storeContract(make);
  });

  it('gives the same records as the one in memory', async () => {
    const backend = await boardManager();
    const include = { board: ['name'] } as const;

    for (const user of [admin, anna, ben]) {
      const [there, here] = [backendOf().dataFor(user), backend.dataFor(user)];

      for (const entity of [board, person, membership, meeting, agendaItem]) {
        const [expected, found] = [await there.find(entity), await here.find(entity)];
        const withoutVersions = (page: typeof found) =>
          texts(page.records).map((each: object) => ({ ...each, version: '' }));

        expect(withoutVersions(found)).toEqual(withoutVersions(expected));
        expect(found.can).toEqual(expected.can);
      }

      expect((await here.get(meeting, m1, { include }))?.related).toEqual(
        (await there.get(meeting, m1, { include }))?.related,
      );
    }

    const query = {
      where: { board: b1, start: { min: Temporal.PlainDateTime.from('2027-01-01T00:00') } },
      sort: [{ by: 'title', direction: 'desc' }],
      page: { offset: 0, limit: 1 },
    } as const;
    const [found, expected] = [
      await backend.dataFor(admin).find(meeting, query),
      await backendOf().dataFor(admin).find(meeting, query),
    ];

    expect(found.records.map((each) => each.title)).toEqual(expected.records.map((each) => each.title));
    expect(found.total).toBe(expected.total);
  });

  it('takes the changes with their rules', async () => {
    const backend = await boardManager();
    const data = backend.dataFor(anna);
    const created = await data.create(meeting, {
      board: b1,
      title: 'Stored',
      start: Temporal.PlainDateTime.from('2027-04-01T09:00'),
    });

    expect(created).toMatchObject({ ok: true, value: { title: 'Stored', location: 'Board room, headquarters' } });

    const id = created.ok ? created.value.id : m1;
    const updated = await data.update(meeting, id, { location: undefined });

    expect(updated.ok && 'location' in updated.value).toBe(false);
    expect(await data.update(meeting, id, { title: '' as never })).toMatchObject({
      ok: false,
      error: { kind: 'invalid' },
    });
    expect((await data.remove(meeting, [id])).ok).toBe(true);
    expect(await data.get(meeting, id)).toBeUndefined();
    expect((await backend.dataFor(ben).update(board, b1, { name: 'x' })).ok).toBe(false);
  });

  it('refuses a change of a row that somebody else changed meanwhile', async () => {
    const store = await make(domain.model);
    const row = { id: 'b9', version: 'v1', position: 0, values: { name: 'Ninth' } };

    await store.transaction((tx) => tx.put('board', row));

    const late = store.transaction(async (tx) => {
      const read = await tx.get('board', 'b9');

      await store.transaction((other) => other.put('board', { ...row, version: 'v2', values: { name: 'Theirs' } }));
      await tx.put('board', { ...row, version: 'v3', values: { name: `${read?.values['name']}, mine` } });
    });

    await expect(late).rejects.toMatchObject({ error: { kind: 'conflict' } });
    expect(await store.read((reader) => reader.get('board', 'b9'))).toMatchObject({ version: 'v2' });
  });

  describe('with the engine\'s rights as policies', () => {
    // A client per user, who the policies know by its headers.
    const clientOf = async ({ id, isAdmin }: typeof admin) => {
      const own = createClient(url ?? 'http://127.0.0.1', key ?? 'none', {
        auth: { persistSession: false },
        global: { headers: { 'x-dspectest-user': id, 'x-dspectest-admin': isAdmin ? 'yes' : 'no' } },
      });

      if (email !== undefined && password !== undefined) {
        await own.auth.signInWithPassword({ email, password });
      }

      return own;
    };
    const guarded = async () => {
      await make(domain.model, policies.sql);

      const backendFor = async (user: typeof admin, first: typeof seeds = []) => {
        const own = await clientOf(user);
        const store = supabaseStore(own, domain.model, options);

        return { client: own, store, backend: backendWith(engine, { store, files: files() }, first) };
      };
      const seeded = await backendFor(admin, seeds);

      await seeded.backend.dataFor(admin).find(board);

      return backendFor;
    };
    const idsOf = (rows: unknown) => (rows as readonly { id: string }[]).map((each) => each.id);

    it('gives each user the records the engine alone would', async () => {
      const backendFor = await guarded();

      for (const user of [admin, anna, ben]) {
        const [there, here] = [backendOf().dataFor(user), (await backendFor(user)).backend.dataFor(user)];

        for (const entity of [board, person, membership, meeting, agendaItem]) {
          const [expected, found] = [await there.find(entity), await here.find(entity)];

          expect(found.records.map((each) => each.id)).toEqual(expected.records.map((each) => each.id));
          expect(found.can).toEqual(expected.can);
        }
      }
    });

    it('gives who asks past the engine only the rows they may read', async () => {
      const backendFor = await guarded();
      const carla = { ...admin, isAdmin: false };
      const rowsOf = async (user: typeof admin, entity: string) =>
        idsOf((await (await backendFor(user)).client.rpc(`${prefix}_rows`, { entity, query: {} })).data);

      expect(await rowsOf(admin, 'meeting')).toEqual(['m1', 'm2', 'm3', 'm4', 'm5']);
      expect(await rowsOf(anna, 'meeting')).toEqual(['m1', 'm2', 'm3', 'm4']);
      expect(await rowsOf(carla, 'meeting')).toEqual(['m5']);
      expect(await rowsOf(anna, 'agenda_item')).toEqual(['i1', 'i2', 'i3']);
      expect(await rowsOf(carla, 'agenda_item')).toEqual([]);
      expect(await rowsOf(carla, 'board')).toEqual(['b1', 'b2', 'b3']);
    });

    it('refuses who writes past the engine what they may not', async () => {
      const backendFor = await guarded();
      // Ben chairs the second board, and is a plain member of the first.
      const { store, client: own } = await backendFor(ben);
      const change = (entity: string, id: string, values: Record<string, unknown>) =>
        store.transaction(async (tx) => {
          const row = await tx.get(entity, id);

          await tx.put(entity, { id, version: 'changed', position: 0, ...row, values: { ...row?.values, ...values } });
        });

      await expect(change('meeting', 'm1', { title: 'Mine' })).rejects.toMatchObject({ error: { kind: 'forbidden' } });
      await expect(change('board', 'b2', { name: 'Mine' })).rejects.toBeInstanceOf(DataError);
      await expect(change('meeting', 'm9', { board: 'b1', title: 'New', start: '2027-06-01T09:00:00' })).rejects
        .toMatchObject({ error: { kind: 'forbidden' } });
      await expect(change('agendaItem', 'i1', { title: 'Mine' })).rejects.toMatchObject({
        error: { kind: 'forbidden' },
      });
      // Nobody moves a record to where they may not write.
      await expect(change('meeting', 'm4', { board: 'b1' })).rejects.toMatchObject({ error: { kind: 'forbidden' } });
      await expect(store.transaction((tx) => tx.get('meeting', 'm5'))).resolves.toBeUndefined();

      await change('meeting', 'm4', { title: 'Audit, again' });
      await change('agendaItem', 'i9', { meeting: 'm4', title: 'New', duration: 15 });

      const { data } = await own.rpc(`${prefix}_rows`, { entity: 'meeting', query: {} });

      expect((data as { id: string; title: string }[]).map((each) => each.title)).toEqual([
        'Budget',
        'Strategy',
        'Review',
        'Audit, again',
      ]);
    });

    it('takes a user\'s changes with their rules, which write as the user', async () => {
      const backendFor = await guarded();
      const data = (await backendFor(anna)).backend.dataFor(anna);
      const created = await data.create(meeting, {
        board: b1,
        title: 'Guarded',
        start: Temporal.PlainDateTime.from('2027-04-01T09:00'),
      });

      expect(created).toMatchObject({ ok: true, value: { title: 'Guarded', items: 3 } });
      expect(
        await data.create(meeting, {
          board: BoardId.of('b3'),
          title: 'Theirs',
          start: Temporal.PlainDateTime.from('2027-04-01T09:00'),
        }),
      )
        .toMatchObject({ ok: false, error: { kind: 'forbidden' } });
      expect((await data.remove(meeting, [created.ok ? created.value.id : m1])).ok).toBe(true);
    });
  });

  describe('upgraded', () => {
    const others = ['task', 'todo', 'place', 'label'].map((each) => `drop table if exists "${prefix}${each}" cascade;`);
    const inOne = (sql: string) => run(`begin;\n${sql}\ncommit;`);
    const installedNow = () =>
      JSON.parse(
        execFileSync(command, [...args, '-At', '-c', `select domain from "${prefix}_installed"`]).toString(),
      );
    const known = async (entity: string) => {
      for (let tries = 0; tries < 100; tries += 1) {
        if ((await client.rpc(`${prefix}_count`, { entity, query: {} })).error === null) {
          return;
        }

        await new Promise((resolve) => setTimeout(resolve, 100));
      }

      throw new Error(`The API does not know "${entity}".`);
    };

    it('keeps the rows of what was renamed, and takes what was dropped away', async () => {
      inOne([dropSql(domain.model), ...others, supabaseUpgrade(soonerEngine, { prefix }).sql].join('\n'));
      await known('task');

      const before = supabaseStore(client, sooner.model, { prefix });
      const values = { title: 'Write', topic: 'Docs', room: 'R1', note: 'Soon', done: true, place: 'p1' };

      await before.transaction(async (tx) => {
        await tx.put('place', { id: 'p1', version: 'v1', position: 0, values: { name: 'Here' } });
        await tx.put('task', { id: 't1', version: 'v1', position: 0, values });
        await tx.put('task', { id: 't2', version: 'v1', position: 1, values: { title: 'Read' } });
      });

      const installed = installedNow();

      expect(installed).toEqual(domainToJson(sooner));
      expect(supabaseUpgrade(laterEngine, { prefix, installed }).sql).toBe('');

      const upgrade = supabaseUpgrade(laterEngine, { prefix, installed, steps, user: laterUser });

      inOne(upgrade.sql);
      await known('label');

      const after = supabaseStore(client, later.model, { prefix });

      expect(await after.read((reader) => reader.rows('todo'))).toEqual([
        { id: 't1', version: 'v1', position: 0, values: { title: 'Write', subject: 'Docs', note: 'Soon', done: true } },
        { id: 't2', version: 'v1', position: 1, values: { title: 'Read' } },
      ]);
      expect(
        await after.read((reader) => reader.rows('todo', { where: { kind: 'where', where: { subject: 'Docs' } } })),
      )
        .toHaveLength(1);
      expect((await client.rpc(`${prefix}_count`, { entity: 'place', query: {} })).error).not.toBeNull();
      expect(installedNow()).toEqual(domainToJson(later));

      // The same upgrade again starts from what is no longer there, and changes nothing.
      expect(() => inOne(upgrade.sql)).toThrow('The database has another domain');
      expect(await after.read((reader) => reader.count('todo'))).toBe(2);

      // From what is installed now, nothing is left to do, also with the steps still there.
      inOne(supabaseUpgrade(laterEngine, { prefix, installed: installedNow(), steps, user: laterUser }).sql);
      expect(await after.read((reader) => reader.count('todo'))).toBe(2);
    });
  });

  describe('with what its tables refuse themselves', () => {
    const put = (
      store: Awaited<ReturnType<typeof make>>,
      entity: string,
      id: string,
      values: Record<string, unknown>,
    ) => store.transaction((tx) => tx.put(entity, { id, version: 'v1', position: 0, values }));
    const conflict = { error: { kind: 'conflict' } };

    it('refuses who found a unique value free that somebody else took meanwhile', async () => {
      const inner = await make(domain.model);
      let isRaced = false;
      // Somebody else's record, put after the engine asked and before its own rows are written.
      const store: typeof inner = {
        ...inner,
        transaction: (work) =>
          inner.transaction(async (tx) => {
            const result = await work(tx);

            if (isRaced) {
              isRaced = false;
              await put(inner, 'organization', 'theirs', { name: 'Twice' });
            }

            return result;
          }),
      };
      const data = backendWith(engine, { store, files: files() }, seeds).dataFor(admin);

      await data.find(organization);
      isRaced = true;

      expect(await data.create(organization, { name: 'Twice' })).toMatchObject({ ok: false, ...conflict });
      expect((await data.find(organization, { where: { name: 'Twice' } })).total).toBe(1);
      // Asked again, the engine's own check answers.
      expect(await data.create(organization, { name: 'Twice' })).toMatchObject({
        ok: false,
        error: { kind: 'invalid' },
      });
    });

    it('refuses a row past the engine without a required value, or to a record that is not there', async () => {
      const store = await make(domain.model);
      const start = '2027-06-01T09:00:00';

      await put(store, 'board', 'b1', { name: 'First' });

      await expect(put(store, 'meeting', 'm1', { board: 'b1', start })).rejects.toMatchObject(conflict);
      await expect(put(store, 'meeting', 'm1', { board: 'b9', title: 'Lost', start })).rejects.toMatchObject(conflict);
      await put(store, 'meeting', 'm1', { board: 'b1', title: 'Found', start });
      // A record that is still pointed to stays.
      await expect(store.transaction((tx) => tx.delete('board', 'b1'))).rejects.toMatchObject(conflict);
      // In one transaction the order does not matter.
      await store.transaction(async (tx) => {
        await tx.put('meeting', {
          id: 'm2',
          version: 'v1',
          position: 1,
          values: { board: 'b2', title: 'Early', start },
        });
        await tx.put('board', { id: 'b2', version: 'v1', position: 1, values: { name: 'Second' } });
      });

      expect(await store.read((reader) => reader.count('meeting'))).toBe(2);
    });

    it('leaves a row that is there alone, and refuses it when it is written as it is', async () => {
      const loose = defineModel([entity(id('thing'), { fields: { name: text(), size: text() } })]);
      const strict = defineModel([entity(id('thing'), { fields: { name: text({ required: true }), size: text() } })]);
      const store = await make(loose);

      await put(store, 'thing', 't1', { size: 'small' });
      run(`begin;\n${supabaseSchema(strict, options)}\ncommit;`);

      expect(await store.read((reader) => reader.count('thing'))).toBe(1);
      await expect(put(store, 'thing', 't1', { size: 'large' })).rejects.toMatchObject(conflict);
      await put(store, 'thing', 't1', { name: 'Named', size: 'large' });

      // No longer required: the constraint goes with the next run.
      run(`begin;\n${supabaseSchema(loose, options)}\ncommit;`);
      await put(store, 'thing', 't1', { size: 'huge' });
    });
  });

  it('keeps the files\' contents', async () => {
    const store = files();
    await make(domain.model);

    const staged = await store.stage(new File(['minutes'], 'minutes.txt', { type: 'text/plain' }), 'anna');

    expect(staged).toMatchObject({ name: 'minutes.txt', type: 'text/plain', size: 7, uploadedBy: 'anna' });
    expect(await store.staged(staged.id, 'anna')).toMatchObject({ id: staged.id, name: 'minutes.txt' });
    expect(await store.staged(staged.id, 'ben')).toBeUndefined();

    await store.keep([staged.id]);

    expect(await store.staged(staged.id, 'anna')).toBeUndefined();
    expect(await (await fetch((await store.url(staged.id)) ?? '')).text()).toBe('minutes');

    await store.remove([staged.id]);

    expect(await store.url(staged.id)).toBeUndefined();
  });
});
