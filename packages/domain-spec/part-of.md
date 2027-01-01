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

- It is short for `belongsTo(id, { required: true, onDelete: 'cascade' })`: the same field, the same type of its value.
  The engine, the stores, the conditions, the formulas and `app-kit` need no change.
- Its options are those of `belongsTo` without `required`, `onDelete` and `multiple`, which it says itself: `readOnly`
  (a part that never moves to another whole), `unique` (at most one part per whole), `restricted`.
- Only at the top of an entity: within a group, a list or a state a relation holds the other record whatever its
  `onDelete`, so a part there would not go with its whole. `entity()` refuses it there.
- `belongsTo` stays as it is, for every reference. Its `cascade` stays too: for a record that goes with another one, but
  may be without any.
- Beside `list`: a `list` has parts without a life of their own, saved with the whole; `partOf` is for parts that are
  records themselves.
- A `link` says it for both of its sides already, and stays as it is.

## What it does not do

- No other direction: a meeting's definition still does not name its agenda items. A `hasMany` instead of `belongsTo` was
  considered:
  - The part's type would no longer be complete in its own definition (`meeting` would come from the meeting's), only in
    the whole model's.
  - `belongsTo` would still be needed for the references.
- Nothing follows from being a part: no rights (`allow(document, { as: 'meeting' })` says those) and no order (`order`
  says that).

## For and against

- For: the definition says what is meant, in one word; `required` and `cascade` cannot be set apart by mistake.
- Against: a second way to write the same relation. To keep it one way each, `entity()` could refuse a `belongsTo` with
  both `required` and `cascade`.

## What it takes

- `src/main/dsl/fields.ts`: `partOf`, built on `belongsTo`; exported by the main entry.
- `src/main/dsl/entity.ts`: the refusal within a group, a list or a state.
- The tests: the field, its type, the refusal.
- The places that say it by options today: four in `board-manager-next` (`meeting.ts`, `document.ts`, two in
  `agenda.ts`), the tests' board manager, the example of `DESIGN.md`.
- `DESIGN.md`, "Entities and relations": the rule.

## Open

- Whether `belongsTo` with `required` and `cascade` is refused then. Proposed: yes.
- Whether the field's data notes that it is a part (`part: true`), so an overview of the model can show it. The refusal
  within a group needs such a mark anyway. Proposed: yes.
