# world-clock

World clock: what time it is elsewhere. An app of pico:apps (see the `AGENTS.md` of `pico-apps`, `../../`) with a build
of its own, without any framework; the shell knows it only by `public/apps.json`.

- picoui's conventions apply (`../../../picoui/CONVENTIONS.md`).
- `npm run build` writes one module, `dist/index.js`, with its own copy of picoui, and `dist/icon.svg`.
- Its settings (`src/main/settings-element.ts`: the cities, how the time is written), kept by
  `host.settings`. Without them (no answer) the app shows its defaults.
- picoui's elements are registered as `world-clock-…` (`src/main/ui.ts`).
