import type { AppElement, AppHost } from 'app-api';
import { StrictMode } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';

import { i18nAdapterOf } from './i18n.js';
import { MAX_TITLE_LENGTH } from './note.js';
import { NoteStore } from './note-store.js';
import { NotesApp } from './notes-app.js';
import { NotesRouter } from './router.js';

export { NotesElement };

const NEW_PATH = 'new';

// One for the page's life, so what could not be saved is kept while another app is shown; another user is another page.
let store: NoteStore | undefined;

/** The app's element: a React root while it is connected. */
class NotesElement extends HTMLElement implements AppElement {
  host!: AppHost;

  #root: Root | undefined;
  #connection: AbortController | undefined;

  connectedCallback(): void {
    const { host } = this;
    const notes = store ??= new NoteStore(host.fetch);
    const router = new NotesRouter(host.basePath);

    // `/notes/new?title=…`, also a link of another app: the note is made, and its own URL replaces this one, so
    // neither a reload nor the way back makes another.
    const followUrl = () => {
      // Once the notes are there.
      if (router.getPath() === NEW_PATH && !host.may('create')) {
        router.replace('');
      } else if (router.getPath() === NEW_PATH && notes.getState().status === 'ready') {
        const title = new URLSearchParams(location.search).get('title') ?? '';

        router.replace(notes.create(title.slice(0, MAX_TITLE_LENGTH)).id);
      } else {
        router.notify();
      }
    };

    this.#connection = new AbortController();

    const { signal } = this.#connection;

    const load = async () => {
      await notes.load();

      if (!signal.aborted) {
        followUrl();
      }
    };

    window.addEventListener('popstate', followUrl, { signal });
    followUrl();
    void load();

    this.#root = createRoot(this);
    this.#root.render(
      <StrictMode>
        <NotesApp
          host={host}
          i18n={i18nAdapterOf(host)}
          store={notes}
          router={router}
          load={() => void load()}
        />
      </StrictMode>,
    );
  }

  disconnectedCallback(): void {
    this.#connection?.abort();
    store?.save();
    this.#root?.unmount();
    this.#root = undefined;
  }
}
