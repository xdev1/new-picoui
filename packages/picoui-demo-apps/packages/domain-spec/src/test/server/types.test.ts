import { describe, expect, expectTypeOf, it } from 'vitest';

import type { Data } from '../../main/index.js';
import { action, defineDomain } from '../../main/index.js';
import { defineServer, inMemory, provide, seed, serverFor } from '../../main/server/index.js';
import {
  approveMinutes,
  BoardId,
  board,
  cancel,
  computedFields,
  domain,
  MeetingId,
  markHeld,
  meeting,
  model,
  organization,
  PersonId,
  person,
} from '../board-manager.js';
import type { User } from './board-manager-server.js';
import { access, anna, backendOf, handlers, server } from './board-manager-server.js';

const data = backendOf().dataFor(anna);
const m1 = MeetingId.of('m1');
const start = Temporal.PlainDateTime.from('2027-04-01T10:00');

describe('the types of the server', () => {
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
});

// Never called: only the compiler reads it. Each line is wrong for one reason.
async function mistakes(other: Data) {
  // Queries
  // @ts-expect-error: a condition on a field that is not there
  await data.find(meeting, { where: { titel: 'x' } });
  // @ts-expect-error: a filter's value of another type
  await data.find(meeting, { where: { attendee: BoardId.of('b1') } });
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
  const { allow, handle, onCreate, onSave } = serverFor<User>();

  // @ts-expect-error: the user, not asked whether there is one
  handle(domain, cancel, ({ user }) => user.id);
  // @ts-expect-error: a rule's user, likewise
  onSave(domain, meeting, ({ user }) => user.id);
  // Right: asked.
  handle(domain, cancel, ({ user }) => user?.id);
  // @ts-expect-error: a parameter with a typo
  handle(domain, cancel, ({ params }) => params.reasn);
  // @ts-expect-error: a state without its field
  handle(domain, cancel, ({ record, tx }) => tx.update(meeting, record.id, { status: { is: 'cancelled' } }));
  // @ts-expect-error: a state that is not there
  handle(domain, cancel, ({ record, tx }) => tx.update(meeting, record.id, { status: { is: 'gone' } }));
  // @ts-expect-error: `before` of a new record
  onCreate(domain, meeting, ({ before }) => before);
  // @ts-expect-error: the record before, not asked whether there was one
  onSave(domain, meeting, ({ before }) => before.title);
  // @ts-expect-error: a refusal at a field that is not there
  onSave(domain, meeting, ({ reject }) => reject('titel', 'x'));
  // @ts-expect-error: a value for a field that is not computed
  provide(domain, meeting, { title: () => 'x' });
  // @ts-expect-error: a first record without a required field
  seed(meeting, [{ id: 'm1', title: 'x', start }]);

  // Access
  // @ts-expect-error: a condition on a field that is not there
  allow(domain, meeting, { read: () => ({ bord: BoardId.of('b1') }) });
  // @ts-expect-error: a user's value with a typo
  allow(domain, meeting, { read: ({ user }) => user.isAdmn });
  // @ts-expect-error: a condition of another type
  allow(domain, meeting, { read: ({ user }) => ({ board: user.id }) });
  // @ts-expect-error: the rights of a record no relation names
  allow(domain, meeting, { as: 'title' });
  // @ts-expect-error: an action that is not the entity's
  allow(domain, board, { actions: { cancel: () => true } });
  // @ts-expect-error: the readers of a field that is not restricted
  allow(domain, meeting, { fields: { title: { read: () => true } } });
  // @ts-expect-error: an open field that is not there
  allow(domain, organization, { openFields: ['nam'] });

  // The server
  // @ts-expect-error: an action without a handler
  defineServer({ domain, access, handlers: [handle(domain, cancel, () => {})] });
  // @ts-expect-error: no handlers at all
  defineServer({ domain, access });
  const forOthers = serverFor<{ name: string }>();
  const others = [forOthers.allow(domain, board, {})];

  // @ts-expect-error: rights for another type of a user
  defineServer({ domain, access: others, handlers, userId: (user: User) => user.id });
  // @ts-expect-error: a rule for another type of a user
  defineServer({ domain, access, handlers, rules: [forOthers.onCreate(domain, board, () => {})] });
  // @ts-expect-error: a handler for another type of a user
  defineServer({ domain, access, handlers: [...handlers, forOthers.handle(domain, cancel, () => {})] });
  // @ts-expect-error: a user of another type
  inMemory(server).dataFor({ id: PersonId.of('p1') });

  const plain = defineDomain({ model, timeZone: 'UTC', formulas: computedFields });

  // Right: without actions there are no handlers.
  defineServer({ domain: plain, access: [] });
  // Right: an action without parameters, and one whose parameters may be left out.
  await data.run(approveMinutes, m1);

  return [other, action];
}

void mistakes;
