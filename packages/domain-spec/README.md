# domain-spec

The business of an app described in TypeScript: its entities, its actions and its rules. The views read the description,
and so does the engine that runs it: one description, no second one for the server. No view and no look of its own, and
no dependency.

```sh
npm install domain-spec
```

```ts
import { defineDomain, defineModel, entity, id, text } from 'domain-spec';
import { defineEngine, inMemory } from 'domain-spec/engine';

const BoardId = id('board');
const board = entity(BoardId, { fields: { name: text({ required: true, unique: true }) } });

const domain = defineDomain({ model: defineModel([board]), timeZone: 'Europe/Berlin' });
const engine = defineEngine({ domain, access: [], userId: (user: { id: string }) => user.id });

const data = inMemory(engine).dataFor({ id: 'anna' });
```

- `domain-spec`: what an app describes its business with.
- `domain-spec/engine`: the engine (the rights, the rules, the handlers), what runs it on a store, and a store in memory.
- `domain-spec/wire`: the calls as JSON, between the views and a backend elsewhere.
- `domain-spec/supabase`: a store and the files in Supabase, and the SQL that installs and upgrades its tables, with the
  engine's rights as policies. It needs `@supabase/supabase-js`.
- `domain-spec/reading`: what a kit of views reads a domain with.

Node 26 or newer, or a browser with `Temporal`. License: MIT.
