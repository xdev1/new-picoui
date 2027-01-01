# domain-spec

The business of an app described in TypeScript: its entities, its actions and its rules. The views read the description,
and so does the engine that runs it: one description, no second one for the server. No view and no look of its own, and
no dependency.

A workspace of this repository, not published: an app here names it in its `package.json` (`"domain-spec": "*"`).

```ts
import { boolean, defineDomain, defineModel, domainFor, entity, id, text } from 'domain-spec';
import { defineEngine, engineFor, inMemory } from 'domain-spec/engine';

const BoardId = id('board');
const board = entity(BoardId, {
  fields: { name: text({ required: true, unique: true }), closed: boolean({ readOnly: true }) },
});
const model = defineModel([board]);

// Only an open board can be closed.
const close = domainFor(model).action(board, 'close', { when: { closed: false } });
const domain = defineDomain({ model, actions: [close] });

type User = { id: string; isAdmin: boolean };

const { allow, handle } = engineFor<typeof domain, User>();
const isAdmin = ({ user }: { user: User }) => user.isAdmin;

const engine = defineEngine({
  domain,
  access: [allow(board, { read: () => true, write: isAdmin, actions: { close: isAdmin } })],
  handlers: [handle(close, ({ record, tx }) => tx.update(board, record.id, { closed: true }))],
});

const data = inMemory(engine, { timeZone: 'Europe/Berlin' }).dataFor({ id: 'anna', isAdmin: true });
```

A server runs the same engine on its own store, here in PostgreSQL, with a backend for each tenant:

```ts
import { diskFiles } from 'domain-spec/disk';
import { connect } from 'domain-spec/engine';
import { postgresStore, upgradePostgres } from 'domain-spec/postgres';
import { Pool } from 'pg';

const pool = new Pool({ connectionString });
const files = diskFiles({ folder: '/var/lib/app/files', url: '/files', secret });

await upgradePostgres(pool, domain); // makes the tables, or brings them to the domain

const backendOf = (tenant: string) =>
  connect(engine, {
    store: postgresStore(pool, domain.model, { tenant }),
    files: files.storeOf(tenant),
    timeZone: 'Europe/Berlin',
  });

// The app's server at `/files`: files.serve(request)
```

- `domain-spec`: what an app describes its business with.
- `domain-spec/engine`: the engine (the rights, the rules, the handlers), what runs it on a store, and a store in memory.
- `domain-spec/disk`: the files in a folder of the server.
- `domain-spec/s3`: the files in a bucket of S3, or of a storage with its interface.
- `domain-spec/file-system`: folders and files by their paths, like a file system.
- `domain-spec/postgres`: a store in PostgreSQL, for one tenant or many.
- `domain-spec/wire`: the calls as JSON, between the views and a backend elsewhere.
- `domain-spec/reading`: what a kit of views reads a domain with.

Node 26 or newer, or a browser with `Temporal`. License: MIT.
