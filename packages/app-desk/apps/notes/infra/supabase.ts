import type { SupabaseClient } from '@supabase/supabase-js';

import type { Category, NoteRecord, NotesPort } from '../ports.js';

export { notesOf };

/** The rows of an answer of the database; a failed one throws. */
function rowsOf<Row>(answer: { data: Row | null; error: { message: string } | null }): Row {
  if (answer.error || answer.data === null) {
    throw new Error(answer.error?.message ?? 'No answer.');
  }

  return answer.data;
}

/**
 * The tables `notes_categories`, `notes_notes` and `notes_favorites`: their row-level rules give the notes to who
 * may use the app in the tenant, and the favorites only to their user.
 */
function notesOf(client: SupabaseClient, tenantId: string, userId: string): NotesPort {
  const notes = () => client.from('notes_notes');
  const categories = () => client.from('notes_categories');

  return {
    async load() {
      const [categoryRows, noteRows, favoriteRows] = await Promise.all([
        categories().select('id, parent, name').eq('tenant_id', tenantId).order('name').then(rowsOf),
        notes()
          .select('id, category, title, text, updated_at, deleted_at, author:profiles (user_id, name)')
          .eq('tenant_id', tenantId)
          .order('updated_at', { ascending: false })
          .then(rowsOf),
        client.from('notes_favorites').select('note').eq('tenant_id', tenantId).then(rowsOf),
      ]);

      return {
        categories: categoryRows as Category[],
        notes: noteRows as unknown as NoteRecord[],
        favorites: (favoriteRows as { note: string }[]).map(({ note }) => note),
      };
    },

    async recent(count) {
      const rows = rowsOf(
        await notes()
          .select('title, updated_at, author:profiles (name)')
          .eq('tenant_id', tenantId)
          .is('deleted_at', null)
          .order('updated_at', { ascending: false })
          .limit(count)
          .overrideTypes<{ title: string; updated_at: string; author: { name: string } | null }[]>(),
      );

      return rows.map(({ title, updated_at, author }) => ({ title, updated_at, author: author?.name ?? '' }));
    },

    async counts() {
      const [noteRows, categoryRows] = await Promise.all([
        notes().select('deleted_at').eq('tenant_id', tenantId).then(rowsOf),
        categories().select('id').eq('tenant_id', tenantId).then(rowsOf),
      ]);

      const deleted = noteRows.filter((note) => note.deleted_at !== null).length;

      return { notes: noteRows.length - deleted, categories: categoryRows.length, deleted };
    },

    async addNote(category) {
      const row = rowsOf(
        await notes().insert({ tenant_id: tenantId, title: 'New note', category }).select('id').single(),
      ) as { id: string };

      return row.id;
    },

    async saveNote(id, { title, text }) {
      rowsOf(await notes().update({ title, text, updated_at: new Date().toISOString() }).eq('id', id).select('id'));
    },

    async setFavorite(id, favorite) {
      const table = client.from('notes_favorites');

      rowsOf(
        favorite
          ? await table.insert({ tenant_id: tenantId, note: id }).select('id')
          : await table.delete().eq('note', id).eq('user_id', userId).select('id'),
      );
    },

    async moveNotes(ids, category) {
      rowsOf(await notes().update({ category }).in('id', ids).select('id'));
    },

    async setDeleted(ids, deleted) {
      const time = deleted ? new Date().toISOString() : null;

      rowsOf(await notes().update({ deleted_at: time }).in('id', ids).select('id'));
    },

    async removeNotes(ids) {
      rowsOf(await notes().delete().in('id', ids).select('id'));
    },

    async addCategory(parent, name) {
      rowsOf(await categories().insert({ tenant_id: tenantId, parent, name }).select('id'));
    },

    async renameCategory(id, name) {
      rowsOf(await categories().update({ name }).eq('id', id).select('id'));
    },

    async moveCategory(id, parent) {
      rowsOf(await categories().update({ parent }).eq('id', id).select('id'));
    },

    // The database only lets go of what refers to a deleted category: its content is moved up first.
    async removeCategory({ id, parent }) {
      rowsOf(await categories().update({ parent }).eq('parent', id).select('id'));
      rowsOf(await notes().update({ category: parent }).eq('category', id).select('id'));
      rowsOf(await categories().delete().eq('id', id).select('id'));
    },
  };
}
