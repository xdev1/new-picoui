# configuration

Two apps of pico:apps (see the `AGENTS.md` of `pico-apps`, `../../`), built together with its shell; in React:

- Settings (`src/main/settings/`): what each user sets for themselves: Personal (the app's start), Appearance, and their
  settings of the apps.
- Administration (`src/main/administration/`): what applies to everybody: Users (also the groups and the rules of the
  sign-in), Apps, System. Only for administrators: the server refuses it to anybody else, and the shell does not show it
  to them.

picoui's conventions apply (`../../../picoui/CONVENTIONS.md`).

- One package, as both are the same frame (`src/main/frame/`) with other subjects; the shell loads each on its own.
- Real is in the settings "Apps", and of "Appearance" the look and the language: the shell's settings; in the
  administration the users, the groups, the apps and who may open them. Of the rest only the layout is there: its data is made
  up, nothing is saved. The texts are English.
- The frame: an app frame with `nav="rail"`, the app's icon (its manifest's) on top, a module per subject (`subjects.tsx` of each app: all of them with their
  entries and pages).
- A subject is a tree of its entries (picoui's nav tree) beside the chosen entry's page. Its URLs: `/<subject>/<entry>`,
  `/apps/<id>` for an app; `/<subject>` shows the first entry.
  - Narrower than `45em` one of the two at a time: `/<subject>` is the tree, and the breadcrumb leads back to it.
- A page with a "Save" tells the frame that it has unsaved changes (`useUnsavedChanges()`, `frame/unsaved-changes.ts`):
  the user is asked before another entry (also by Back or Forward), and by the shell before another app
  (`host.guardLeave()`).
- The search above the tree goes through every subject of its app: the matches in place of the tree, a folder per
  subject. It finds an entry by its label, its subject and its `keywords`, the settings on its page; an app by its title
  and description, as nobody knows what its settings are. Enter opens the first match, Escape and another subject of the
  rail empty it.
- An app has a page in both: in the settings the element the app brings (`settings` of `defineApp()`), loaded with the
  page; in the administration where it comes from, who may open it, and below that the element the app brings for the
  administrators (`administration` of `defineApp()`).
  - Both elements are shown by `frame/app-part.tsx` (`AppPart`): loaded with the page, a status view when that fails.
- The groups are the rights: no role beside them. "Administrators" is a built-in group: neither renamed nor deleted.
  - An app is open to everybody, or only to the groups on its page ("Only for"); an administrator who is in none of them
    cannot open it either. Saved by a button: between two choices it could be open to everybody.
- What a group may do in the apps is in its drawer: a checkbox per permission the apps' manifests name, below the app's
  title; without any such app, no section. Also for "Administrators".
- The users and the groups are the server's (`/api/administration`, see "The server" in the `AGENTS.md` of `pico-apps`):
  - What both sides know of it: `src/main/administration/api.ts`, which the server imports. The pages ask it by
    `directory-client.ts`; each load of a table asks for all of them, and the browser sorts and searches.
  - They are changed in a drawer (`use-changes.ts`), which stays open with the server's reason when it refuses. With
    something changed (`watched-form.tsx`), it asks before it is closed, and the shell before the app is left.
  - Deleting a user deletes what the apps have of them; locking one keeps it.
- Their hosts have more than any other app's (`src/main/host.ts`): both the other apps (the administration all of them, the settings those the user may open); the
  administration also `createAdministration(id)`, the settings `createSettings(id)` and the user's language and look (`Appearance`, whose values are declared here). The shell adds
  that for these two alone; `app-api` does not know it.
