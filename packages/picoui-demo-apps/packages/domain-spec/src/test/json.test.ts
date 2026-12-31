import { describe, expect, it } from 'vitest';

import type { RecordOf } from '../main/index.js';
import { entity, fromJson, id, number, text, toJson } from '../main/index.js';
import { BoardId, document, MeetingId, meeting, organization, person } from './board-manager.js';

const budget: RecordOf<typeof meeting> = {
  id: MeetingId.of('m1'),
  version: '1',
  board: BoardId.of('b1'),
  title: 'Budget',
  start: Temporal.PlainDateTime.from('2027-01-10T09:00'),
  location: undefined,
  status: { is: 'held', minutes: 'draft' },
  duration: 20,
  end: undefined,
  sections: 0,
  items: 3,
  documents: 0,
};

const budgetJson = {
  id: 'm1',
  version: '1',
  board: 'b1',
  title: 'Budget',
  start: '2027-01-10T09:00:00',
  status: { is: 'held', minutes: 'draft' },
  duration: 20,
  sections: 0,
  items: 3,
  documents: 0,
};

describe('a record as JSON', () => {
  it('has its dates as texts, and no empty field', () => {
    expect(toJson(meeting, budget)).toEqual(budgetJson);
    expect(JSON.parse(JSON.stringify(toJson(meeting, budget)))).toEqual(budgetJson);
  });

  it('is the same record again', () => {
    const result = fromJson(meeting, budgetJson);

    const { location: _, end: __, ...values } = budget;

    expect(result).toEqual({ ok: true, value: { ...values, hidden: [] } });
  });

  it('has a group and a list always, and a file with its time', () => {
    const uploadedAt = '2027-01-01T08:00:00Z';
    const file = { id: 'f1', name: 'Plan.pdf', type: 'pdf', size: 10, uploadedAt, uploadedBy: 'Anna' };

    expect(fromJson(organization, { id: 'o1', version: '1', name: 'Acme', people: 2 }))
      .toMatchObject({ ok: true, value: { address: {} } });
    expect(fromJson(person, { id: 'p1', version: '1', name: 'Anna', email: 'a@b.c' }))
      .toMatchObject({ ok: true, value: { boards: [], roles: [] } });

    const result = fromJson(document, { id: 'd1', version: '1', meeting: 'm1', file });

    expect(result).toMatchObject({ ok: true, value: { file: { uploadedAt: Temporal.Instant.from(uploadedAt) } } });
    expect(result.ok && toJson(document, result.value)).toEqual({ id: 'd1', version: '1', meeting: 'm1', file });
  });

  it('is refused with a message by field', () => {
    const problemsOf = (input: unknown) => {
      const result = fromJson(meeting, input);

      return result.ok ? [] : result.error.problems;
    };

    expect(problemsOf('x')).toEqual([{ field: '', code: 'type' }]);
    expect(problemsOf({ ...budgetJson, start: '2027-02-30T09:00', title: null, items: '3' })).toEqual([
      { field: 'start', code: 'type' },
      { field: 'items', code: 'type' },
      { field: 'title', code: 'required' },
    ]);
    expect(problemsOf({ ...budgetJson, status: { is: 'cancelled' } })).toEqual([{
      field: 'status.reason',
      code: 'required',
    }]);
    expect(problemsOf({ ...budgetJson, status: { is: 'constructor' } })).toEqual([{ field: 'status', code: 'choice' }]);
    expect(problemsOf({ ...budgetJson, version: undefined })).toEqual([{ field: 'version', code: 'required' }]);
  });

  it('may hide a restricted field, and no other', () => {
    const employee = entity(id('employee'), {
      fields: { name: text({ required: true }), salary: number({ required: true, restricted: true }) },
    });

    const result = fromJson(employee, { id: 'e1', version: '1', name: 'Anna', hidden: ['salary'] });

    expect(result).toEqual({ ok: true, value: { id: 'e1', version: '1', name: 'Anna', hidden: ['salary'] } });
    expect(result.ok && toJson(employee, result.value)).toEqual({
      id: 'e1',
      version: '1',
      name: 'Anna',
      hidden: ['salary'],
    });
    expect(fromJson(employee, { id: 'e1', version: '1', salary: 1, hidden: ['name'] }))
      .toMatchObject({ error: { problems: [{ field: 'name', code: 'required' }] } });
  });
});
