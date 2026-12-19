# board-manager-next

`board-manager-next`: the board manager (`../../src/main/board-manager/`) again, built on `app-kit`: its business
described in app-kit's DSL, everything else app-kit's or the app's own components. The board manager stays as it is
beside it, so the two can be compared.

- picoui's conventions apply (`../../../picoui/CONVENTIONS.md`); app-kit's decisions are in its `AGENTS.md`.
- A workspace of the root, private (`"private": true`).
- `src/main/definition.ts`: the whole app in the DSL (the entities, the actions, the modules); `OWN:` marks what stays
  a component of the app's.
- `src/main/data.ts`: the in-memory backend (`createData()`: the seed, the computed values, the filters, the actions'
  handlers); `texts/en.ts`: the app's English texts; `home-page.tsx`: its start page, its only component so far.
- `src/main/board-manager-next-demo.ts`: the app's element (`appElement`), its routes after `#board-manager-next`;
  in picoui's explorer through the package's `demo-apps.ts`.
