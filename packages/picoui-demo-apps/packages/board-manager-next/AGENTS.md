# board-manager-next

`board-manager-next`: the board manager (`../../src/main/board-manager/`) again, with the same functions, built on
`app-kit`: its business described with `domain-spec`, everything else app-kit's or the app's own components. The board
manager stays as it is beside it, so the two can be compared.

- picoui's conventions apply (`../../../picoui/CONVENTIONS.md`); the decisions of `app-kit` and `domain-spec` are in their `AGENTS.md`.
- A workspace of the root, private (`"private": true`).
- `src/main/`, each folder importing only from those below it in this list, `domain/` and `shared/` from none.
  `domain/` imports `domain-spec` only, `infra/` also `app-kit` (the saved filters): no React in them.
  - `app/`: `app.tsx` (`defineApp`: the modules and how each shows its entity), `demo-element.ts` (the app's element by
    `appElement`, its routes after `#board-manager-next`; in picoui's explorer through the package's `demo-apps.ts`)
    and the look of the app's own components (`board-manager-next.css`, the block `board-manager-next`).
  - `infra/in-memory/`: `ports.ts` (`createPorts()`: the app's ports on adapters in memory, the saved filters in the
    browser), the only file that names an adapter, and `seed/`: the first records, and the filters colleagues share.
  - `features/`: the app's own components, what is no list, form or record page of app-kit's.
    - `home/`: the start page (a way into each module; the next meetings, those to approve and what needs a look as
      `ListCard`s). "Next" and "overdue" go by the day: a meeting of today is a next one until the day is over.
    - `meetings/`: the meetings' table, and a meeting's page, shown, edited and created, on `EntityTable` and `EntityForm` (app-kit's "A form
      and a table in plain React"); `boards/`, `members/` and `organizations/` likewise.
      The lists in the tabs are `EntityTable`s too. What has no page of its own (a membership, a document's name) and a new
      record of a tab is an `EntityForm` in a dialog.
    - `minutes/`: a held meeting's tab "Minutes", the items' minutes as one document (`useOrderedList`), each
      item's minutes and decision edited in their place, by the form that the agenda has in a dialog (`agenda-minutes-form.tsx`).
    - `agenda/`: a meeting's tab "Agenda", an `EntityTable` in groups by its sections; an item's form, that of its minutes, and the
      sections' own table (in a drawer).
  - `domain/`: the business (`domain-spec`), no UI: `entities.ts`, `actions.ts` (with what they do), `rules.ts` (the
    computed values, the filters, what a save brings along), `domain.ts` (the entities and the rules as one, by
    `defineDomain`), `countries.ts`.
    - A file per kind, not per entity: the entities name each other, so files of their own would import each other in
      circles, and an action needs its entity as soon as it is loaded.
  - `shared/texts/`: the app's English texts (`en.ts`), those of its own components with the prefix
    `own` (`useText()`, typed). English only.
- Rules of the agenda: a new item goes to its section's end, without a section before "Any other business"; the items of
  a deleted section stay, before it too.
