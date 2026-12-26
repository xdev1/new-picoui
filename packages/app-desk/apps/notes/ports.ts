import type { AppHost } from '../../src/main/apps.js';

export type { Category, NoteCounts, NoteRecord, NotesPort, RecentNote };
export { notesOf };

/** A category of a tenant's notes; they nest to any depth. */
type Category = {
  id: string;
  /** The category it is in; `null`: at the top. */
  parent: string | null;
  name: string;
};

/** A note as the backend keeps it. */
type NoteRecord = {
  id: string;
  category: string | null;
  /** Its author's profile; none: the account is gone. */
  author: { user_id: string; name: string } | null;
  title: string;
  /** Formatted: the rich text editor's HTML. */
  text: string;
  updated_at: string;
  /** In the trash since then; `null`: not deleted. */
  deleted_at: string | null;
};

/** A note of the card "Recent notes". */
type RecentNote = {
  title: string;
  /** Its author's name; `''`: the account is gone. */
  author: string;
  updated_at: string;
};

/** A tenant's numbers of the card "Notes". */
type NoteCounts = {
  /** The notes that are not in the trash. */
  notes: number;
  categories: number;
  /** The notes in the trash. */
  deleted: number;
};

/** A tenant's notes and their categories, shared by its members, and the user's own favorites. */
type NotesPort = {
  /** Everything of the tenant: the categories by name, the notes with the one changed last first. */
  load(): Promise<{ categories: Category[]; notes: NoteRecord[]; favorites: string[] }>;
  /** The notes changed last that are not in the trash, at most `count`. */
  recent(count: number): Promise<RecentNote[]>;
  counts(): Promise<NoteCounts>;

  /** A new, empty note of the user's in the category (`null`: in none); its id. */
  addNote(category: string | null): Promise<string>;
  saveNote(id: string, content: { title: string; text: string }): Promise<void>;
  /** Marks the note as a favorite of the user's, or no longer. */
  setFavorite(id: string, favorite: boolean): Promise<void>;
  /** Puts the notes into the category (`null`: into none). */
  moveNotes(ids: readonly string[], category: string | null): Promise<void>;
  /** Puts the notes into the trash, or back. */
  setDeleted(ids: readonly string[], deleted: boolean): Promise<void>;
  /** Deletes the notes for good. */
  removeNotes(ids: readonly string[]): Promise<void>;

  addCategory(parent: string | null, name: string): Promise<void>;
  renameCategory(id: string, name: string): Promise<void>;
  /** Puts the category into another one (`null`: at the top). */
  moveCategory(id: string, parent: string | null): Promise<void>;
  /** Removes the category; its notes (also those in the trash) and its categories move up to its parent. */
  removeCategory(category: Category): Promise<void>;
};

/** The tenant's notes on the backend the app runs on: only its adapter is loaded. */
async function notesOf({ backend, tenant, user }: Pick<AppHost, 'backend' | 'tenant' | 'user'>): Promise<NotesPort> {
  return backend.kind === 'supabase'
    ? (await import('./infra/supabase.js')).notesOf(backend.client, tenant.id, user.id)
    : (await import('./infra/in-memory.js')).notesOf(tenant.id, user);
}
