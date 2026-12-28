import { describe, expect, it } from 'vitest';

import {
  allowChanges,
  belongsTo,
  boolean,
  checkSave,
  count,
  DataError,
  defineDomain,
  entity,
  fields,
  inMemoryProvider,
  list,
  number,
  onlyIf,
  onRemove,
  onSave,
  seed,
  text,
} from '../../main/index.js';

// Rooms and their bookings, whose rules refuse some changes.
const room = entity('room', {
  fields: { name: text({ required: true }), removals: number({ default: 0 }), bookings: count(() => booking, 'room') },
  title: 'name',
});

const booking = entity('booking', {
  fields: {
    name: text({ required: true }),
    note: text(),
    room: belongsTo(() => room, { required: true, onDelete: 'cascade' }),
    day: number({ required: true }),
    closed: boolean(),
    reason: onlyIf((values) => values['closed'] === true, text({ required: true })),
  },
  title: 'name',
});

const plan = entity('plan', {
  fields: { name: text({ required: true }), rooms: list(fields({ room: belongsTo(() => room) })) },
  title: 'name',
});

const removed: string[] = [];

const domain = defineDomain({
  entities: [room, booking, plan],
  rules: [
    checkSave(booking, (record, _before, records) => {
      if (record.name === 'never') {
        return 'Not this one';
      }

      const taken = records.all(booking).some((each) =>
        each.id !== record.id && each.room === record.room && each.day === record.day
      );

      return taken ? { day: 'roomIsTaken' } : undefined;
    }),
    allowChanges(booking, { edit: (record) => !record.closed, remove: (record) => !record.closed }),
    onRemove(booking, (record, records) => {
      removed.push(record.name);

      const given = records.get(room, record.room);

      if (given !== undefined) {
        records.patch(room, given.id, { removals: (given.removals ?? 0) + 1 });
      }
    }),
    onSave(room, (record) => {
      if (record.name === 'broken') {
        throw new DataError('invalid', { message: { key: 'brokenRoom' } });
      }
    }),
  ],
});

const providerOf = () =>
  inMemoryProvider(domain, {
    seed: [
      seed(room, [{ id: 'r1', name: 'Blue' }, { id: 'r2', name: 'Red' }]),
      seed(booking, [
        { id: 'b1', name: 'Ada', room: 'r1', day: 1, note: 'Old' },
        { id: 'b2', name: 'Bob', room: 'r1', day: 2, closed: true, reason: 'Done' },
      ]),
      seed(plan, [{ id: 'p1', name: 'Plan', rooms: [{ room: 'r2' }] }]),
    ],
  });

const errorOf = async (change: Promise<unknown>): Promise<unknown> => change.then(() => undefined, (error) => error);

describe('a check across records', () => {
  it('refuses a new and a changed record, on its field or as a whole', async () => {
    const data = providerOf();

    expect(await errorOf(data.create(booking, { name: 'Eve', room: 'r1', day: 1 })))
      .toMatchObject({ kind: 'invalid', fields: { day: { key: 'roomIsTaken' } } });
    expect(await errorOf(data.create(booking, { name: 'never', room: 'r2', day: 1 })))
      .toMatchObject({ kind: 'invalid', detail: { key: 'Not this one' } });

    const { id, version } = await data.create(booking, { name: 'Eve', room: 'r2', day: 1 });
    const values = { name: 'Eve', room: 'r1', day: 1, closed: false };

    expect(await errorOf(data.update(booking, id, values, version))).toMatchObject({ kind: 'invalid' });
    await expect(data.update(booking, id, { ...values, day: 3 }, version)).resolves.toMatchObject({ day: 3 });
  });
});

describe('a record whose state allows no change', () => {
  it('says so with its rights, and is refused', async () => {
    const data = providerOf();
    const closed = await data.get(booking, 'b2');

    expect(closed.can).toMatchObject({ edit: false, remove: false });
    expect((await data.get(booking, 'b1')).can['edit']).not.toBe(false);
    expect(await errorOf(data.update(booking, 'b2', { ...closed, note: 'New' }, closed.version)))
      .toMatchObject({ kind: 'invalid', detail: { key: 'actionNotPossible' } });
    expect(await errorOf(data.remove(booking, ['b1', 'b2']))).toMatchObject({ kind: 'invalid' });
    await expect(data.get(booking, 'b1')).resolves.toBeDefined();
  });

  it('is refused without the right, too', async () => {
    const data = inMemoryProvider(domain, {
      seed: [seed(room, [{ id: 'r1', name: 'Blue' }])],
      can: () => ({ edit: false, remove: false }),
    });

    expect(await errorOf(data.update(room, 'r1', { name: 'Green' }, '1'))).toMatchObject({ kind: 'forbidden' });
    expect(await errorOf(data.remove(room, ['r1']))).toMatchObject({ kind: 'forbidden' });
  });
});

describe('what a delete brings along', () => {
  it('is called for the record, and for those that go with it', async () => {
    const data = providerOf();

    removed.length = 0;
    await data.remove(booking, ['b1']);
    expect(removed).toEqual(['Ada']);
    expect(await data.get(room, 'r1')).toMatchObject({ removals: 1 });

    await data.remove(room, ['r1']);
    expect(removed).toEqual(['Ada', 'Bob']);
  });
});

describe('a change', () => {
  it('is made as a whole or not at all', async () => {
    const data = providerOf();
    const before = await data.get(room, 'r1');

    expect(await errorOf(data.create(room, { name: 'broken' }))).toMatchObject({ detail: { key: 'brokenRoom' } });
    expect((await data.find(room, {})).total).toBe(2);
    expect(await errorOf(data.update(room, 'r1', { name: 'broken' }, before.version))).toBeInstanceOf(DataError);
    expect(await data.get(room, 'r1')).toMatchObject({ name: 'Blue', version: before.version });
  });

  it('clears an emptied field, and one that is not asked for', async () => {
    const data = providerOf();
    const { id, version } = await data.create(booking, {
      name: 'Eve',
      room: 'r2',
      day: 1,
      note: 'Old',
      reason: 'Not asked for',
    });

    expect((await data.get(booking, id)).reason).toBeUndefined();

    const saved = await data.update(
      booking,
      id,
      { name: 'Eve', room: 'r2', day: 1, closed: false, note: undefined } as never,
      version,
    );

    expect(saved.note).toBeUndefined();
    expect(await errorOf(data.create(booking, { name: 'Eve', room: 'r2', day: 2, closed: true })))
      .toMatchObject({ fields: { reason: { key: 'required' } } });
  });
});

describe('a relation in a list', () => {
  it('has its record\'s title, and keeps the record from being deleted', async () => {
    const data = providerOf();

    expect((await data.get(plan, 'p1')).refs).toMatchObject({ 'rooms.room': [{ id: 'r2', title: 'Red' }] });
    expect(await errorOf(data.remove(room, ['r2']))).toMatchObject({ detail: { key: 'removeRestricted' } });
  });
});
