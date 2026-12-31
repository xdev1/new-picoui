import { describe, expect, expectTypeOf, it } from 'vitest';

import { defineEngine, engineFor, inMemory, seed } from '../../main/engine/index.js';
import type { Data } from '../../main/index.js';
import { and, belongsTo, defineDomain, domainFor, entity, exists, id, not, or, text, today } from '../../main/index.js';
import {
  approveMinutes,
  BoardId,
  board,
  cancel,
  computedFields,
  document,
  domain,
  MeetingId,
  markHeld,
  meeting,
  membership,
  model,
  organization,
  PersonId,
  person,
} from '../board-manager.js';
import type { User } from './board-manager-engine.js';
import { access, anna, backendOf, engine, handlers } from './board-manager-engine.js';

const data = backendOf().dataFor(anna);
const m1 = MeetingId.of('m1');
const start = Temporal.PlainDateTime.from('2027-04-01T10:00');

describe('the types of the engine', () => {
  it('know what a query brings along', async () => {
    const { records, can } = await data.find(meeting, {
      where: { attendee: anna.id, status: 'planned' },
      sort: 'start',
      include: { board: ['name'] },
    });
    const [first] = records;

    expectTypeOf(can.create).toEqualTypeOf<boolean>();
    expectTypeOf(first?.related.board?.name).toEqualTypeOf<string | undefined>();
    expectTypeOf(first?.can.cancel).toEqualTypeOf<boolean | undefined>();

    const one = await data.get(person, PersonId.of('ben'), { include: { boards: ['name'] } });

    expectTypeOf(one?.related.boards[0]?.name).toEqualTypeOf<string | undefined>();
    expect(records.map(({ title, related }) => `${title}, ${related.board?.name ?? ''}`)).toHaveLength(3);
  });

  it('know the conditions a query combines', async () => {
    const { records } = await data.find(meeting, {
      where: and({ attendee: anna.id }, or({ status: 'planned', start: { min: today } }, not({ 'board.name': 'x' }))),
    });

    expectTypeOf(records[0]?.title).toEqualTypeOf<string | undefined>();
  });
});

// Never called: only the compiler reads it. Each line is wrong for one reason.
async function mistakes(other: Data) {
  // Queries
  // @ts-expect-error: a condition on a field that is not there
  await data.find(meeting, { where: { titel: 'x' } });
  // @ts-expect-error: a filter's value of another type
  await data.find(meeting, { where: { attendee: BoardId.of('b1') } });
  // @ts-expect-error: a combined condition on a field that is not there
  await data.find(meeting, { where: or({ status: 'planned' }, { status: 'held', titel: 'x' }) });
  // @ts-expect-error: a combined condition with a value that is none of the field's
  await data.find(meeting, { where: not({ status: 'gone' }) });
  // @ts-expect-error: two ways to ask at once
  await data.find(meeting, { where: { title: { not: 'x', in: ['y'] } } });
  // @ts-expect-error: a text is no day
  await data.find(meeting, { where: { title: { min: today } } });
  // @ts-expect-error: other records are asked for by a filter
  await data.find(meeting, { where: exists(membership, { person: anna.id }) });
  // @ts-expect-error: a sort with a typo
  await data.find(meeting, { sort: 'board.nam' });
  // @ts-expect-error: a related record's field with a typo
  await data.find(meeting, { include: { board: ['nam'] } });
  // @ts-expect-error: a field that is no relation
  await data.find(meeting, { include: { title: ['name'] } });
  // @ts-expect-error: a related record nobody asked for
  (await data.get(meeting, m1))?.related.board;
  // @ts-expect-error: a related record's field nobody asked for
  (await data.get(meeting, m1, { include: { board: ['name'] } }))?.related.board?.description;
  // @ts-expect-error: a related record that may be missing
  (await data.get(meeting, m1, { include: { board: ['name'] } }))?.related.board.name;
  // @ts-expect-error: another entity's id
  await data.get(meeting, BoardId.of('b1'));
  // @ts-expect-error: the right to an action that is not the entity's
  (await data.get(board, BoardId.of('b1')))?.can.cancel;
  // @ts-expect-error: the choices of a field that is no relation
  await data.choices(meeting, 'title', { values: {}, show: [] });
  // @ts-expect-error: a shown field with a typo
  await data.choices(meeting, 'board', { values: {}, show: ['nam'] });

  // Writes
  // @ts-expect-error: a new record without a required field
  await data.create(meeting, { board: BoardId.of('b1'), start });
  // @ts-expect-error: a computed field
  await data.create(meeting, { board: BoardId.of('b1'), title: 'x', start, items: 3 });
  // @ts-expect-error: a required field that is emptied
  await data.update(meeting, m1, { title: undefined });
  // @ts-expect-error: a computed field that is changed
  await data.update(meeting, m1, { items: 3 });
  // @ts-expect-error: a read-only field that a user changes
  await data.update(meeting, m1, { status: { is: 'planned' } });
  // @ts-expect-error: a read-only field that a user gives a new record
  await data.create(membership, { board: BoardId.of('b1'), person: PersonId.of('p1'), since: start.toPlainDate() });
  // @ts-expect-error: a place that is none
  await data.move(meeting, m1, {});
  // @ts-expect-error: a result that was not asked whether it is one
  (await data.update(meeting, m1, { title: 'x' })).value;
  // @ts-expect-error: an action without its parameters
  await data.run(cancel, m1);
  // @ts-expect-error: an action's parameter of another type
  await data.run(cancel, m1, { reason: 3 });
  // @ts-expect-error: an action of another entity's record
  await data.run(markHeld, BoardId.of('b1'));

  // Handlers and rules
  const { allow, beforeSave, handle, onCreate, onSave, provide } = engineFor<typeof domain, User>();
  const { action } = domainFor(model);
  const copyMeeting = action(meeting, 'copy', { result: { copy: belongsTo(MeetingId, { required: true }) } });
  const importMeetings = action(meeting, 'import', { on: 'entity' });

  // @ts-expect-error: the user, not asked whether there is one
  handle(cancel, ({ user }) => user.id);
  // @ts-expect-error: a rule's user, likewise
  onSave(meeting, ({ user }) => user.id);
  // Right: asked.
  handle(cancel, ({ user }) => user?.id);
  // @ts-expect-error: a rule before the save that gives a field that is not there
  beforeSave(meeting, () => ({ titel: 'x' }));
  // @ts-expect-error: its values, not asked whether they are there
  beforeSave(meeting, ({ values }) => ({ title: values.title.trim() }));
  // @ts-expect-error: a result the action does not describe
  handle(copyMeeting, () => ({ copy: 'm9' }));
  // @ts-expect-error: no result where the action describes one
  handle(copyMeeting, () => {});
  // @ts-expect-error: a record of an action of the entity as a whole
  handle(importMeetings, ({ record }) => record);
  // @ts-expect-error: an action of the entity, run with a record
  await data.run(importMeetings, m1);
  // @ts-expect-error: an action of a record, run without one
  await data.run(cancel, { reason: 'x' });
  // Right: a result, one per record.
  expectTypeOf(await data.run(copyMeeting, [m1])).toExtend<{ ok: boolean }>();
  // @ts-expect-error: a code the domain's errors do not have
  onSave(meeting, ({ reject }) => reject('title', 'boardBusi'));
  // Right: the engine knows its domain's codes, for what is written with it.
  engineFor<typeof engine.domain, User>().onSave(meeting, ({ reject }) => reject('title', 'boardBusy'));
  // @ts-expect-error: a code they do not have, likewise
  engineFor<typeof engine.domain, User>().onSave(meeting, ({ reject }) => reject('title', 'boardBusi'));

  // Entities and files
  const stranger = entity(id('stranger'), { fields: { name: text({ required: true }) } });

  // @ts-expect-error: an entity of another model
  await data.find(stranger);
  // @ts-expect-error: a new record of one
  await data.create(stranger, { name: 'x' });
  // @ts-expect-error: one of the engine's own code
  onSave(meeting, ({ tx }) => tx.find(stranger));
  // Right: the field that is a file.
  await data.fileUrl(document, 'd1' as never, 'file');
  // @ts-expect-error: a field that is none
  await data.fileUrl(document, 'd1' as never, 'meeting');
  // @ts-expect-error: a sort by an object, whose keys have no order
  await data.find(meeting, { sort: { start: 'desc' } });
  // Right: several, the first one first.
  await data.find(meeting, { sort: ['board.name', { by: 'start', direction: 'desc' }] });
  // @ts-expect-error: a parameter with a typo
  handle(cancel, ({ params }) => params.reasn);
  // @ts-expect-error: a state without its field
  handle(cancel, ({ record, tx }) => tx.update(meeting, record.id, { status: { is: 'cancelled' } }));
  // @ts-expect-error: a state that is not there
  handle(cancel, ({ record, tx }) => tx.update(meeting, record.id, { status: { is: 'gone' } }));
  // @ts-expect-error: `before` of a new record
  onCreate(meeting, ({ before }) => before);
  // @ts-expect-error: the record before, not asked whether there was one
  onSave(meeting, ({ before }) => before.title);
  // @ts-expect-error: a refusal at a field that is not there
  onSave(meeting, ({ reject }) => reject('titel', 'boardBusy'));
  // @ts-expect-error: a value for a field that is not computed
  provide(meeting, { title: () => 'x' });
  // @ts-expect-error: a first record without a required field
  seed(meeting, [{ id: 'm1', title: 'x', start }]);

  // Access
  // @ts-expect-error: a condition on a field that is not there
  allow(meeting, { read: () => ({ bord: BoardId.of('b1') }) });
  // @ts-expect-error: a user's value with a typo
  allow(meeting, { read: ({ user }) => user.isAdmn });
  // @ts-expect-error: a condition of another type
  allow(meeting, { read: ({ user }) => ({ board: user.id }) });
  // @ts-expect-error: a combined condition on a field that is not there
  allow(meeting, { read: ({ user }) => user.isAdmin || or({ status: 'planned' }, { bord: BoardId.of('b1') }) });
  // @ts-expect-error: a field of the record with a typo
  allow(meeting, { read: ({ user, own }) => exists(membership, { board: own('bord'), person: user.id }) });
  // @ts-expect-error: a field of the record of another type
  allow(meeting, { read: ({ user, own }) => exists(membership, { board: own('id'), person: user.id }) });
  // @ts-expect-error: the rights of a record no relation names
  allow(meeting, { as: 'title' });
  // @ts-expect-error: an action that is not the entity's
  allow(board, { actions: { cancel: () => true } });
  // @ts-expect-error: the readers of a field that is not restricted
  allow(meeting, { fields: { title: { read: () => true } } });
  // @ts-expect-error: an open field that is not there
  allow(organization, { openFields: ['nam'] });

  // The engine
  // @ts-expect-error: an action without a handler
  defineEngine({ domain, access, handlers: [handle(cancel, () => {})] });
  // @ts-expect-error: no handlers at all
  defineEngine({ domain, access });
  const forOthers = engineFor<typeof domain, { name: string }>();
  const others = [forOthers.allow(board, {})];

  // @ts-expect-error: rights for another type of a user
  defineEngine({ domain, access: others, handlers, userId: (user: User) => user.id });
  // @ts-expect-error: a rule for another type of a user
  defineEngine({ domain, access, handlers, rules: [forOthers.onCreate(board, () => {})] });
  // @ts-expect-error: a handler for another type of a user
  defineEngine({ domain, access, handlers: [...handlers, forOthers.handle(cancel, () => {})] });
  // @ts-expect-error: a user of another type
  inMemory(engine, { timeZone: 'UTC' }).dataFor({ id: PersonId.of('p1') });

  const plain = defineDomain({ model, formulas: computedFields });

  // Right: without actions there are no handlers.
  defineEngine({ domain: plain, access: [] });
  // Right: an action without parameters, and one whose parameters may be left out.
  await data.run(approveMinutes, m1);

  return [other];
}

void mistakes;
