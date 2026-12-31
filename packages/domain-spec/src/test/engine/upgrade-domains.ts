import { defineEngine, engineFor } from '../../main/engine/index.js';
import { belongsTo, boolean, defineDomain, defineModel, entity, id, longText, number, text } from '../../main/index.js';

export { later, laterEngine, sooner, soonerEngine };

// A domain as it is installed, and as it is a while later: an entity and a field renamed, one of
// each gone, one of each new.

type User = { readonly id: string };

const PlaceId = id('place');

const sooner = defineDomain({
  model: defineModel([
    entity(id('task'), {
      fields: {
        title: text({ required: true }),
        topic: text(),
        room: text(),
        note: longText(),
        done: boolean(),
        place: belongsTo(PlaceId),
      },
    }),
    entity(PlaceId, { fields: { name: text() } }),
  ]),
  timeZone: 'Europe/Berlin',
});

const TodoId = id('todo');
const todo = entity(TodoId, {
  fields: {
    title: text({ required: true }),
    subject: text(),
    note: longText(),
    done: boolean(),
    points: number(),
  },
});

const later = defineDomain({
  model: defineModel([todo, entity(id('label'), { fields: { name: text(), todo: belongsTo(TodoId) } })]),
  timeZone: 'Europe/Berlin',
});

const soonerEngine = defineEngine({ domain: sooner, access: [], userId: (user: User) => user.id });

const laterEngine = defineEngine({
  domain: later,
  access: [
    engineFor<typeof later, User>().allow(todo, { read: () => true, write: ({ user }) => ({ subject: user.id }) }),
  ],
  userId: (user: User) => user.id,
});
