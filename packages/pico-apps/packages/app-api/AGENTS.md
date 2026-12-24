# app-api

What an app of pico:apps and its shell know of each other: `defineApp()`, `AppHost`, `AppManifest`. See "The apps" in the
`AGENTS.md` of `pico-apps` (`../../`).

- picoui's conventions apply (`../../../picoui/CONVENTIONS.md`).
- `app-api/server`: the same for an app's part of the server, `defineAppServer()`; an entry of its own, as it has Node's
  types.
- All an app may import of pico:apps, so it stays small: types, `defineApp()` and `defineAppServer()`. Of picoui only types.
- A change that breaks an app built before raises `API_VERSION`.
