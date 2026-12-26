import type { Category, NoteRecord, NotesPort } from '../ports.js';

export { notesOf };

/** A tenant's notes in the page's memory. */
type TenantNotes = {
  categories: Category[];
  notes: NoteRecord[];
  /** The ids of each user's favorites, by the user's id. */
  favorites: Map<string, Set<string>>;
};

/** A made-up colleague, the author of some of the first notes. */
const colleague = { user_id: 'notes-demo-colleague', name: 'Priya Nair' } as const;

const DAY = 24 * 60 * 60 * 1000;

/** Every tenant's notes in the page's memory, by the tenant's id: gone with the page. */
const tenants = new Map<string, TenantNotes>();

/** What a tenant starts with: a few categories and notes, some of the first user's who opens them. */
function firstNotes(user: NoteRecord['author']): TenantNotes {
  const ago = (days: number) => new Date(Date.now() - days * DAY).toISOString();

  const note = (
    id: string,
    category: string | null,
    author: NoteRecord['author'],
    title: string,
    text: string,
    days: number,
    deleted = false,
  ): NoteRecord => ({
    id,
    category,
    author,
    title,
    text,
    updated_at: ago(days),
    deleted_at: deleted ? ago(days) : null,
  });

  return {
    categories: [
      { id: 'meetings', parent: null, name: 'Meetings' },
      { id: 'weekly', parent: 'meetings', name: 'Weekly' },
      { id: 'projects', parent: null, name: 'Projects' },
      { id: 'ideas', parent: null, name: 'Ideas' },
    ],
    notes: [
      note(
        'n1',
        'projects',
        user,
        'Launch plan',
        '<h2>Launch plan</h2><p>The three steps to the release:</p>'
          + '<ul><li><p>Freeze the features</p></li><li><p>Two weeks of testing</p></li></ul>',
        0.1,
      ),
      note(
        'n2',
        'weekly',
        colleague,
        'Weekly, calendar week 51',
        '<p>Present: everybody but Sam.</p><p><strong>Decided:</strong> the new onboarding starts in January.</p>',
        1,
      ),
      note('n3', 'weekly', user, 'Weekly, calendar week 50', '<p>Short one. The budget is approved.</p>', 8),
      note(
        'n4',
        'ideas',
        colleague,
        'A dark mode for the reports',
        '<p>Asked for by three customers this month.</p>',
        3,
      ),
      note('n5', null, user, 'Shopping list for the offsite', '<p>Markers, sticky notes, coffee.</p>', 5),
      note('n6', 'projects', colleague, 'Retrospective', '<p>What went well, what did not, what we change.</p>', 12),
      note('n7', 'ideas', user, 'Old idea', '<p>No longer needed.</p>', 20, true),
    ],
    favorites: new Map(),
  };
}

function notesOf(tenantId: string, user: { id: string; name: string }): NotesPort {
  const author = { user_id: user.id, name: user.name };
  const own = tenants.getOrInsertComputed(tenantId, () => firstNotes(author));
  const favorites = own.favorites.getOrInsertComputed(user.id, () => new Set(['n1']));

  const sorted = () => own.notes.toSorted((a, b) => b.updated_at.localeCompare(a.updated_at));

  /** Changes the notes of the ids; an id of no note is left out. */
  const change = (ids: readonly string[], changes: Partial<NoteRecord>) => {
    own.notes = own.notes.map((note) => (ids.includes(note.id) ? { ...note, ...changes } : note));
  };

  /** Changes the category of the id; one that is gone is refused. */
  const changeCategory = (id: string, changes: Partial<Category>) => {
    if (!own.categories.some((category) => category.id === id)) {
      throw new Error('This category is gone.');
    }

    own.categories = own.categories.map((category) => (category.id === id ? { ...category, ...changes } : category));
  };

  return {
    async load() {
      return {
        categories: own.categories.toSorted((a, b) => a.name.localeCompare(b.name)),
        notes: sorted(),
        favorites: [...favorites],
      };
    },

    async recent(count) {
      return sorted()
        .filter((note) => note.deleted_at === null)
        .slice(0, count)
        .map(({ title, updated_at, author: by }) => ({ title, updated_at, author: by?.name ?? '' }));
    },

    async counts() {
      const deleted = own.notes.filter((note) => note.deleted_at !== null).length;

      return { notes: own.notes.length - deleted, categories: own.categories.length, deleted };
    },

    async addNote(category) {
      const id = crypto.randomUUID();

      own.notes.push({
        id,
        category,
        author,
        title: 'New note',
        text: '',
        updated_at: new Date().toISOString(),
        deleted_at: null,
      });

      return id;
    },

    async saveNote(id, content) {
      if (!own.notes.some((note) => note.id === id)) {
        throw new Error('This note is gone.');
      }

      change([id], { ...content, updated_at: new Date().toISOString() });
    },

    async setFavorite(id, favorite) {
      if (favorite) {
        favorites.add(id);
      } else {
        favorites.delete(id);
      }
    },

    async moveNotes(ids, category) {
      change(ids, { category });
    },

    async setDeleted(ids, deleted) {
      change(ids, { deleted_at: deleted ? new Date().toISOString() : null });
    },

    async removeNotes(ids) {
      own.notes = own.notes.filter((note) => !ids.includes(note.id));

      for (const users of own.favorites.values()) {
        for (const id of ids) {
          users.delete(id);
        }
      }
    },

    async addCategory(parent, name) {
      own.categories.push({ id: crypto.randomUUID(), parent, name });
    },

    async renameCategory(id, name) {
      changeCategory(id, { name });
    },

    async moveCategory(id, parent) {
      changeCategory(id, { parent });
    },

    async removeCategory({ id, parent }) {
      own.categories = own.categories
        .filter((category) => category.id !== id)
        .map((category) => (category.parent === id ? { ...category, parent } : category));
      own.notes = own.notes.map((note) => (note.category === id ? { ...note, category: parent } : note));
    },
  };
}
