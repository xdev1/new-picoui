import type { AppHost } from 'app-api';

import type { Note } from './note.js';

export type { NotesState };
export { NoteStore };

type NotesState = {
  readonly status: 'loading' | 'failed' | 'ready';
  /** The newest first. */
  readonly notes: readonly Note[];
  /** Whether the last changes could not be saved; the next change tries again, or `save()`. */
  readonly isUnsaved: boolean;
};

// From the last typed letter.
const SAVE_DELAY = 400;

// What a browser still sends of a page that is closed; more has only the normal way.
const MAX_KEEPALIVE_LENGTH = 15_000;

/** The user's notes: changed at once, saved on the server a moment later. */
class NoteStore {
  readonly #fetch: AppHost['fetch'];
  readonly #listeners = new Set<() => void>();
  // The notes that are changed, new or deleted since they were saved.
  readonly #unsaved = new Set<string>();
  #state: NotesState = {
    status: 'loading',
    notes: [],
    isUnsaved: false,
  };
  #changes = 0;
  #timer: ReturnType<typeof setTimeout> | undefined;
  #saving: Promise<void> | undefined;
  #sending: string | undefined;

  constructor(fetch: AppHost['fetch']) {
    this.#fetch = fetch;

    // For the page's life, like the store.
    window.addEventListener('pagehide', () => this.#saveAtEnd());
    window.addEventListener('beforeunload', (event) => {
      if (this.#state.isUnsaved) {
        event.preventDefault();
      }
    });
  }

  readonly getState = (): NotesState => this.#state;

  readonly subscribe = (listener: () => void): () => void => {
    this.#listeners.add(listener);

    return () => this.#listeners.delete(listener);
  };

  /** Loads the notes; those of the last time stay meanwhile, and when it fails. */
  async load(): Promise<void> {
    if (this.#state.status !== 'ready') {
      this.#set({ status: 'loading' });
    }

    await this.save();

    const changes = this.#changes;

    try {
      const notes = await (await this.#send('')).json() as readonly Note[];

      // Not over what was changed meanwhile, or is not saved.
      if (this.#changes === changes && this.#unsaved.size === 0) {
        this.#set({ status: 'ready', notes });
      }
    } catch (error) {
      console.error('The notes could not be loaded.', error);

      if (this.#state.status !== 'ready') {
        this.#set({ status: 'failed' });
      }
    }
  }

  create(title: string): Note {
    const note = {
      id: crypto.randomUUID(),
      title,
      text: '',
      createdAt: new Date().toISOString(),
    };

    this.#change(note.id, [note, ...this.#state.notes]);

    return note;
  }

  update(id: string, changes: Partial<Pick<Note, 'title' | 'text'>>): void {
    this.#change(id, this.#state.notes.map((note) => (note.id === id ? { ...note, ...changes } : note)));
  }

  delete(id: string): void {
    this.#change(id, this.#state.notes.filter((note) => note.id !== id));
  }

  /** Saves now what is not saved yet. */
  save(): Promise<void> {
    clearTimeout(this.#timer);

    return this.#saving ??= this.#saveAll().finally(() => {
      this.#saving = undefined;
    });
  }

  #change(id: string, notes: readonly Note[]): void {
    this.#changes++;
    this.#unsaved.add(id);
    this.#set({ notes });

    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => void this.save(), SAVE_DELAY);
  }

  // One after the other, so an older text never comes after a newer one.
  async #saveAll(): Promise<void> {
    for (const id of this.#unsaved) {
      this.#unsaved.delete(id);
      this.#sending = id;

      try {
        await this.#sendNote(id);
      } catch (error) {
        console.error('A note could not be saved.', error);
        this.#unsaved.add(id);
        this.#set({ isUnsaved: true });

        return;
      } finally {
        this.#sending = undefined;
      }
    }

    if (this.#state.isUnsaved) {
      this.#set({ isUnsaved: false });
    }
  }

  // The page goes: no time for one after the other, and what is on its way may be given up.
  #saveAtEnd(): void {
    for (const id of new Set([...this.#unsaved, ...(this.#sending === undefined ? [] : [this.#sending])])) {
      this.#sendNote(id, true).catch(() => {});
    }
  }

  #sendNote(id: string, isAtEnd = false): Promise<Response> {
    const note = this.#state.notes.find((each) => each.id === id);
    const body = note === undefined ? undefined : JSON.stringify(note);

    return this.#send(`/${id}`, {
      method: body === undefined ? 'DELETE' : 'PUT',
      keepalive: isAtEnd && (body?.length ?? 0) <= MAX_KEEPALIVE_LENGTH,
      ...(body === undefined ? {} : { body }),
    });
  }

  async #send(path: string, init?: RequestInit): Promise<Response> {
    const response = await this.#fetch(path, init);

    if (!response.ok) {
      throw new Error(`Notes${path}: ${response.status}`);
    }

    return response;
  }

  #set(state: Partial<NotesState>): void {
    this.#state = { ...this.#state, ...state };
    this.#listeners.forEach((listener) => listener());
  }
}
