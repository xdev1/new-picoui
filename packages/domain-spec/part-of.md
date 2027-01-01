# domain-spec: `partOf`, a proposal

A proposal, nothing of it is decided or built.

## What it is about

A relation is said once, where the id is kept (`DESIGN.md`, "Entities and relations"). Two different things are said with
the same `belongsTo`:

- A part: an agenda item is a part of its meeting. It has always one, and goes with it.
- A reference: an agenda item has a presenter. It may have none, and both live on their own.

Only the options tell them apart: whoever reads the entity has to conclude the part from `required` with `cascade`.

```ts
const agendaItem = entity(AgendaItemId, {
  fields: {
    meeting: belongsTo(MeetingId, { required: true, onDelete: 'cascade' }),
    presenter: belongsTo(PersonId, { onDelete: 'clear' }),
  },
  order: 'meeting',
});
```

## The proposal

`partOf(id)`: a relation to the record that this one is a part of.

```ts
const agendaItem = entity(AgendaItemId, {
  fields: {
    meeting: partOf(MeetingId),
    presenter: belongsTo(PersonId, { onDelete: 'clear' }),
  },
  order: 'meeting',
});
```

- The difference is what happens when the other record is deleted:
  - `partOf`: this record goes with it (`cascade`).
  - `belongsTo`: this record lives on its own. Deleting the other one is refused (`restrict`, the default), or empties
    the field (`clear`).
- `cascade` is said by `partOf` only: `onDelete` of `belongsTo` takes `'restrict' | 'clear'`, so there is one way to write
  each, and `tsc` refuses the other.
- A part is `required` by default, unlike every other field. One that may be a part of different wholes says
  `required: false`:
  ```ts
  const comment = entity(CommentId, {
    fields: {
      meeting: partOf(MeetingId, { required: false }),
      task: partOf(TaskId, { required: false }),
    },
  });
  ```
- Its other options: `readOnly` (a part that never moves to another whole), `unique` (at most one part per whole),
  `restricted`. No `onDelete` and no `multiple`.
- The field's data stays that of a `belongsTo` with `onDelete: 'cascade'`, which so always means a part: no mark of its own
  (an overview of the model reads it from there). The engine, the stores, the conditions, the formulas, `app-kit` and the
  saved data need no change.
- Only at the top of an entity: within a group, a list or a state a relation holds the other record whatever its
  `onDelete`. `entity()` and `link()` refuse `partOf` there, and `onDelete: 'clear'` too, which is accepted today and does
  nothing.
- Beside `list`: a `list` has parts without a life of their own, saved with the whole; `partOf` is for parts that are
  records themselves.
- A `link` is a part of both of its sides: it is built with `partOf`, and behaves as it does today.

## `belongsTo` becomes `refersTo`

Proposed too, as a step of its own after `partOf`:

```ts
const agendaItem = entity(AgendaItemId, {
  fields: {
    meeting: partOf(MeetingId),
    presenter: refersTo(PersonId, { onDelete: 'clear' }),
  },
  order: 'meeting',
});
```

- Why: in plain English an agenda item "belongs to" its meeting too, so beside `partOf` the name blurs the difference. And
  a presenter is nothing that an item belongs to. `partOf` and `refersTo` say which is which without an explanation.
- Against: `belongsTo` is known from other libraries (Rails, Laravel, Sequelize). But there it means both, the part and
  the reference.
- Only the name changes: the options, the types and the behavior stay. No `belongsTo` is kept beside it.
- The field's `kind` becomes `'relation'`, not `'refersTo'`: both builders make it, and `DESIGN.md` calls both a relation.
  `onDelete: 'cascade'` says which one it is.
- The `kind` is in the domain as JSON (`domainToJson`), so `DOMAIN_FORMAT` goes up. The records do not have it: no saved
  data changes.
- It takes a mechanical replacement: `domain-spec` with its tests and `DESIGN.md`, two places in `app-kit`
  (`form/places.ts`, `react/fields.tsx`), the domain of `board-manager-next`, and the unused store in
  `boxroom/domain-spec/supabase/`.

## What it does not do

- No other direction: a meeting's definition still does not name its agenda items. A `hasMany` instead of `belongsTo` was
  considered:
  - The part's type would no longer be complete in its own definition (`meeting` would come from the meeting's), only in
    the whole model's.
  - `belongsTo` would still be needed for the references.
- Nothing follows from being a part: no rights (`allow(document, { as: 'meeting' })` says those) and no order (`order`
  says that).

## For and against

- For: the definition says what is meant, in one word, and a part is never written by its options.
- Against: `required` has another default here than in every other field.

## What it takes

- `src/main/dsl/fields.ts`: `partOf`, and `belongsTo` without `cascade`; `partOf` exported by the main entry.
- `src/main/dsl/entity.ts`: `link` with `partOf`; the refusals within a group, a list or a state.
- The tests: the field, its types, the refusals.
- The places that say it by options today: four in `board-manager-next` (`meeting.ts`, `document.ts`, two in
  `agenda.ts`), the tests that use `cascade`, the example of `DESIGN.md`.
- `DESIGN.md`, "Entities and relations": the rule. This file goes then.

## Open

- Both proposals: `partOf`, and the name `refersTo`.
