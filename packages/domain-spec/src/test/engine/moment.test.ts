import { describe, expect, it } from 'vitest';

import { connect, defineEngine, engineFor, inMemory, memoryFiles, memoryStore } from '../../main/engine/index.js';
import { date, defineDomain, defineModel, entity, id, text, today } from '../../main/index.js';
import { domain } from '../board-manager.js';
import { admin, anna, backendOf, engine } from './board-manager-engine.js';

const note = entity(id('note'), {
  fields: { title: text(), since: date({ default: today }), noted: date({ default: today }) },
});
const notes = defineDomain({ model: defineModel([note]) });
const { allow, beforeSave, onCreate } = engineFor<typeof notes, null>();

describe('the time of a backend', () => {
  it('is its time zone\'s, and one day for everybody', async () => {
    const clock = () => Temporal.Instant.from('2027-01-01T23:30:00Z');
    const dayIn = async (timeZone: string) =>
      String((await inMemory(engine, { timeZone, clock }).dataFor(anna).about()).today);

    expect(await dayIn('Europe/Berlin')).toBe('2027-01-02');
    expect(await dayIn('UTC')).toBe('2027-01-01');
    expect((await backendOf().dataFor(anna).about()).timeZone).toBe('Europe/Berlin');
  });

  it('has a time zone that there is', () => {
    const places = { store: memoryStore(domain.model), files: memoryFiles() };

    expect(() => connect(engine, { ...places, timeZone: 'Europe/Berlinn' })).toThrow(RangeError);
  });

  it('stays the same throughout a change that goes past midnight', async () => {
    let now = Temporal.Instant.from('2027-01-10T23:59:59Z');
    const clock = () => {
      const before = now;

      now = now.add({ seconds: 1 });

      return before;
    };
    const days: string[] = [];
    const own = defineEngine({
      domain: notes,
      access: [allow(note, { read: () => true, write: () => ({ since: { min: today } }) })],
      rules: [
        beforeSave(note, (data) => {
          days.push(String(data.today));

          return { noted: data.today };
        }),
        onCreate(note, async ({ record, today: day, tx }) => {
          days.push(String(day));

          if (record.title === 'First') {
            await tx.create(note, { title: 'Second' });
          }
        }),
      ],
    });
    const data = inMemory(own, { timeZone: 'UTC', clock }).dataFor(null);

    expect(await data.create(note, { title: 'First' })).toMatchObject({ ok: true });
    expect(new Set(days)).toEqual(new Set(['2027-01-10']));

    // The next one is of the day after.
    expect(String((await data.about()).today)).toBe('2027-01-11');

    const { records } = await data.find(note);

    expect(records.map(({ since, noted }) => `${since} ${noted}`)).toEqual([
      '2027-01-10 2027-01-10',
      '2027-01-10 2027-01-10',
    ]);
  });

  it('is an upload\'s too', async () => {
    const file = await backendOf().dataFor(admin).upload(new File(['x'], 'x.txt'));

    expect(String(file.uploadedAt)).toBe('2027-01-10T08:00:00Z');
  });
});
