import { describe, expect, it } from 'vitest';

import {
  action,
  belongsTo,
  count,
  defineDomain,
  entity,
  inMemoryFiles,
  inMemoryProvider,
  number,
  onSave,
  seed,
  text,
} from '../../main/index.js';

// A project with its tasks (an order of their own) and its files.
const project = entity('project', {
  fields: { name: text({ required: true }), code: text({ readOnly: true }), tasks: count(() => task, 'project') },
  title: 'name',
});

const task = entity('task', {
  fields: {
    project: belongsTo(() => project, { required: true, onDelete: 'cascade' }),
    name: text({ required: true }),
    saves: number({ readOnly: true, default: 0 }),
  },
  title: 'name',
  order: 'project',
});

const attachment = entity('attachment', {
  file: true,
  fields: { project: belongsTo(() => project, { required: true, onDelete: 'cascade' }) },
  title: 'name',
});

const clean = action(project, 'clean', {
  run: (record, _params, records) => {
    records.remove(task, records.all(task).filter((each) => each.project === record.id).map((each) => each.id));
  },
});

const reverse = action(project, 'reverse', {
  run: (record, _params, records) => {
    const [first, ...rest] = records.all(task).filter((each) => each.project === record.id);

    for (const each of first === undefined ? [] : rest) {
      records.move(task, each.id, { before: records.all(task)[0]?.id ?? each.id });
    }
  },
});

const domain = defineDomain({
  entities: [project, task, attachment],
  rules: [
    onSave(project, (record, before, records) => {
      if (before === undefined) {
        records.insert(task, { project: record.id, name: 'Kickoff' });

        return { code: record.name.toUpperCase() };
      }
    }),
    onSave(task, (_record, before) => (before === undefined ? undefined : { saves: (before.saves ?? 0) + 1 })),
  ],
});

function provider() {
  return inMemoryProvider(domain, {
    seed: [
      seed(project, [{ id: 'p1', name: 'One' }]),
      seed(task, [
        { id: 't1', project: 'p1', name: 'A' },
        { id: 't2', project: 'p1', name: 'B' },
        { id: 't3', project: 'p1', name: 'C' },
      ]),
    ],
  });
}

describe('what a save brings along', () => {
  it('changes the new record and creates others', async () => {
    const data = provider();
    const created = await data.create(project, { name: 'Two' });
    const tasks = await data.find(task, { where: { project: created.id } });

    expect(created.code).toBe('TWO');
    expect(created.tasks).toBe(1);
    expect(tasks.records.map((each) => each.name)).toEqual(['Kickoff']);
  });

  it('is not called for the seed, nor for what a rule changes', async () => {
    const data = provider();
    const { records } = await data.find(project, {});

    expect(records[0]?.code).toBeUndefined();
    expect(records[0]?.tasks).toBe(3);
  });

  it('gets the values before an update', async () => {
    const data = provider();
    const before = await data.get(task, 't1');
    const after = await data.update(task, 't1', { project: 'p1', name: 'A2', saves: before.saves }, before.version);

    expect(after.saves).toBe(1);
  });
});

describe('the records an action changes', () => {
  it('removes others', async () => {
    const data = provider();

    await data.run(clean, ['p1'], {});

    expect((await data.find(task, {})).total).toBe(0);
  });

  it('moves others', async () => {
    const data = provider();

    await data.run(reverse, ['p1'], {});

    expect((await data.find(task, {})).records.map((each) => each.id)).toEqual(['t3', 't2', 't1']);
  });
});

describe('a record that is a file', () => {
  it('has the values of its file, its type by its name', async () => {
    const data = provider();
    const files = inMemoryFiles({ user: 'Ada' });
    const file = await files.upload(new File(['hello'], 'notes.txt', { type: 'text/plain' }));
    const created = await data.create(attachment, { project: 'p1', name: file.name, file: [file] });

    expect(created).toMatchObject({ name: 'notes.txt', type: 'TXT', size: 5, uploadedBy: 'Ada' });
    expect((await data.find(attachment, { search: 'ada' })).total).toBe(1);
  });

  it('has no content once it is discarded', async () => {
    const files = inMemoryFiles();
    const file = await files.upload(new File(['hello'], 'notes.txt'));

    await files.discard([file]);

    expect(files.url(file)).toBeUndefined();
  });

  it('is not uploaded when it is aborted', async () => {
    const files = inMemoryFiles({ delay: 20 });

    await expect(files.upload(new File([''], 'a.txt'), { signal: AbortSignal.abort() })).rejects.toThrow();
  });
});
