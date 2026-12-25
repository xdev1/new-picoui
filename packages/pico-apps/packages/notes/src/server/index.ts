import type { AppRequestContext } from 'app-api/server';
import { defineAppServer } from 'app-api/server';

import type { Note } from '../main/note.js';
import { MAX_TEXT_LENGTH, MAX_TITLE_LENGTH } from '../main/note.js';

export { server };

// The notes as the app has them: a list, and each by its id, which the app makes. The last write wins.
const server = defineAppServer({
  setUp: (database) =>
    database.exec(`
      CREATE TABLE IF NOT EXISTS note (
        user_id TEXT NOT NULL,
        id TEXT NOT NULL,
        title TEXT NOT NULL,
        text TEXT NOT NULL,
        created_at TEXT NOT NULL,
        PRIMARY KEY (user_id, id)
      ) STRICT
    `),

  fetch: async (request, context) => {
    const { path, user, database } = context;

    if (path === '') {
      return request.method === 'GET' ? Response.json(listNotes(context)) : notAllowed('GET');
    }

    const id = /^\/([\w-]{1,64})$/.exec(path)?.[1];

    if (id === undefined) {
      return new Response(null, { status: 404 });
    }

    if (request.method !== 'PUT' && request.method !== 'DELETE') {
      return notAllowed('PUT, DELETE');
    }

    if (!user.may('create')) {
      return new Response(null, { status: 403 });
    }

    if (request.method === 'DELETE') {
      database.prepare('DELETE FROM note WHERE user_id = ? AND id = ?').run(user.id, id);

      return new Response(null, { status: 204 });
    }

    const note = noteOf(await request.json().catch(() => null));

    if (note === undefined) {
      return new Response(null, { status: 400 });
    }

    database.prepare(`
      INSERT INTO note (user_id, id, title, text, created_at) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT (user_id, id) DO UPDATE SET title = excluded.title, text = excluded.text
    `).run(user.id, id, note.title, note.text, note.createdAt);

    return new Response(null, { status: 204 });
  },

  removeUser: (userId, database) => {
    database.prepare('DELETE FROM note WHERE user_id = ?').run(userId);
  },
});

const notAllowed = (allow: string) => new Response(null, { status: 405, headers: { Allow: allow } });

const listNotes = ({ user, database }: AppRequestContext) =>
  database.prepare(`
    SELECT id, title, text, created_at AS createdAt FROM note WHERE user_id = ? ORDER BY created_at DESC
  `).all(user.id);

function noteOf(body: unknown): Omit<Note, 'id'> | undefined {
  const { title, text, createdAt } = (body ?? {}) as Partial<Record<string, unknown>>;

  return typeof title === 'string' && title.length <= MAX_TITLE_LENGTH
      && typeof text === 'string' && text.length <= MAX_TEXT_LENGTH
      && typeof createdAt === 'string' && !Number.isNaN(Date.parse(createdAt))
    ? { title, text, createdAt: new Date(createdAt).toISOString() }
    : undefined;
}
