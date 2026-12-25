# notes

Notes: short texts of the user. An app of pico:apps (see the `AGENTS.md` of `pico-apps`, `../../`), built together with
its shell; in React.

- picoui's conventions apply (`../../../picoui/CONVENTIONS.md`).
- Its URLs: the list, `/<id>` a note, `/new?title=…` makes one (also a link of another app) and is replaced by the
  note's own.
- The notes are on the server (`src/server/`, exported as `notes/server`), per user: GET the list, PUT and DELETE a note
  by its id, which the app makes. The last write wins.
- The permission `create` ("Create notes"): without it a user only reads the notes they have: no new one, no change, no
  deleting; the server refuses these with a 403. `/new` then leads to the list.
- A change shows at once and is saved 400 ms after the last one (`note-store.ts`), one request after the other; also when
  another app is shown and when the page is closed.
  - What could not be saved stays, with a button in the header to try again; the next change tries it too. The browser
    asks before such a page is closed.
  - One store for the page's life, so it keeps that also while another app is shown.
- The limits (`note.ts`: a title of 1000 characters, a text of 100,000) are the fields' and the server's.
