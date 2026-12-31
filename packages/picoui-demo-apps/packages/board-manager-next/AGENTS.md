# board-manager-next

`board-manager-next`: the board manager (`../../src/main/board-manager/`) again, with the same functions, its business described
with `domain-spec`, its forms and tables `app-kit`'s. The board manager stays as it is beside it, so the two can be compared.

- picoui's conventions apply (`../../../picoui/CONVENTIONS.md`); the decisions of `app-kit` and `domain-spec` are in their
  `AGENTS.md` and in `../../../domain-spec/DESIGN.md`.
- A workspace of the root, private (`"private": true`).
- `src/main/`:
  - `app/`: `app.tsx` (the frame, and which page a path shows), `demo-element.tsx` (the app as a custom element on data in memory, its
    paths after `#board-manager-next`; in picoui's explorer through the package's `demo-apps.ts`), and the look of the app's own
    components (`board-manager-next.css`, the block `board-manager-next`).
  - `features/`: the pages, a folder per module, and a meeting's agenda.
  - `domain/`: the business, a file per entity, no UI.
  - `engine/`: its handlers, rules and rights, and the first records (`seed.ts`). No view imports it, only `app/demo-element.tsx`.
  - `shared/texts.ts`: the texts, a plain object. English only.
- The navigation is always the app frame's rail (`nav="rail"`): nothing for the user to set.
- What has no page of its own (a membership, a document's name, an agenda item) and a new record of a tab is an `EntityForm` in a dialog.
- The start page's "next" and "overdue" go by the day: a meeting of today is a next one until the day is over.
- An agenda item's minutes and decision are fields of the item, changed by its form (`features/agenda/agenda-minutes-form.tsx`): no
  action of their own.
- Approved minutes are final: nobody, also no admin, creates, changes, moves or deletes the meeting's agenda items and sections
  (`engine/access.ts`). Its documents can still be added, its own fields changed, and the whole meeting deleted.
- Rules of the agenda: a new item goes to its section's end, without a section before "Any other business"; the items of
  a deleted section stay, before it too.
