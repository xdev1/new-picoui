# board-manager-next

`board-manager-next`: the board manager (`../../src/main/board-manager/`) again, with the same functions, built on
`app-kit`: its business described in app-kit's DSL, everything else app-kit's or the app's own components. The board
manager stays as it is beside it, so the two can be compared.

- picoui's conventions apply (`../../../picoui/CONVENTIONS.md`); app-kit's decisions are in its `AGENTS.md`.
- A workspace of the root, private (`"private": true`).
- `src/main/`, each folder importing only from those below it in this list, `domain/` and `shared/` from none.
  `domain/` and `infra/` import `app-kit` only, never `app-kit/react`: no React in them.
  - `app/`: `app.ts` (`defineApp`: the modules and how each shows its entity), `demo-element.ts` (the app's element by
    `appElement`, its routes after `#board-manager-next`; in picoui's explorer through the package's `demo-apps.ts`)
    and the look of the app's own components (`board-manager-next.css`, the block `board-manager-next`).
  - `infra/in-memory/`: `ports.ts` (`createPorts()`: app-kit's ports on adapters in memory, the saved filters in the
    browser), the only file that names an adapter, and `seed/`: the first records, and the filters colleagues share.
  - `features/`: the app's own components, what is no list, form or record page of app-kit's.
    - `home/`: the start page (a way into each module, the next meetings and those to approve, what needs a look).
    - `agenda/`: a meeting's tabs "Agenda" and "Minutes". The agenda is a table by sections, its items dragged also
      into another section, numbered by their place; its dialogs record an item's minutes and edit the sections, as a
      draft until "Apply". What they change are actions of the domain (`moveItem`, `recordMinutes`, `saveSections`).
  - `domain/`: the business in app-kit's DSL, no UI: `entities.ts`, `actions.ts` (with what they do), `rules.ts` (the
    computed values, the filters, what a save brings along), `domain.ts` (the entities and the rules as one, by
    `defineDomain`), `countries.ts`.
    - A file per kind, not per entity: the entities name each other, so files of their own would import each other in
      circles, and an action needs its entity as soon as it is loaded.
  - `shared/`: `icons.ts`, and `texts/`: the app's English texts (`en.ts`), those of its own components with the prefix
    `own` (`useText()`, typed). English only.
- Rules of the agenda: a new item goes to its section's end, without a section before "Any other business"; the items of
  a deleted section stay, before those without one.
