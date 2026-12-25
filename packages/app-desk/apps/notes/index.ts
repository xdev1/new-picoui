import { css, html, LitElement, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';

import type { ListDetailItem } from 'picoui';
import { DialogsController } from 'picoui';
import 'picoui/button';
import 'picoui/form-actions';
import 'picoui/form-layout';
import 'picoui/list-detail';
import 'picoui/status-view';
import 'picoui/text-field';
import 'picoui/textarea-field';

import type { AppHost, AppManifest } from '../../src/main/apps.js';

export { manifest, NotesApp as element };

/** A line icon as a CSS image, which the shell draws in the color of its place. */
const iconOf = (content: string) =>
  `url("data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.75" `
        + `stroke-linecap="round" stroke-linejoin="round">${content}</svg>`,
    )
  }")`;

const manifest: AppManifest = {
  id: 'notes',
  name: 'Notes',
  description: 'Notes that the members of a workspace share.',
  icon: iconOf(
    '<path d="M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM9 7h6M9 11h6M9 15h4"/>',
  ),
};

/** A row of the table `notes_notes`. */
type Note = {
  id: string;
  /** Its author's profile; none: the account is gone. */
  author: { name: string } | null;
  title: string;
  text: string;
};

/** Notes: a workspace's notes in a list, the chosen one to edit beside it. */
class NotesApp extends LitElement {
  static override properties = {
    host: { attribute: false },
    notes: { state: true },
    selected: { state: true },
    error: { state: true },
  };

  static override styles = css`
    :host {
      display: block;
      height: 100%;
    }

    /* Only its height: its own layout (a flex column) stays. */
    ui-list-detail {
      height: 100%;
    }

    .new,
    .editor {
      padding: 1rem;
    }

    .author {
      margin-block-end: 1rem;
      font-size: 0.875rem;
      opacity: 0.7;
    }
  `;

  /** Set by the shell before the element is connected. */
  declare host: AppHost | null;
  declare notes: readonly Note[];
  /** The id of the note to edit; `''`: none. */
  declare selected: string;
  declare error: string;

  readonly #dialogs = new DialogsController(this);

  constructor() {
    super();

    this.host = null;
    this.notes = [];
    this.selected = '';
    this.error = '';
  }

  override connectedCallback() {
    super.connectedCallback();
    void this.#load();
  }

  /** The app's table, and the tenant every row of it belongs to. */
  get #place() {
    if (!this.host) {
      throw new Error('The app has no host.');
    }

    return { table: this.host.supabase.from('notes_notes'), tenant: this.host.tenant.id };
  }

  override render() {
    if (this.error) {
      return html`<ui-status-view kind="error" message=${this.error}></ui-status-view>`;
    }

    const items: ListDetailItem[] = this.notes.map((note) => ({
      id: note.id,
      label: note.title || 'Untitled',
      description: note.text.split('\n')[0] ?? '',
      detail: note.author?.name ?? '',
    }));

    const note = this.notes.find(({ id }) => id === this.selected);

    return html`
      <ui-list-detail label="Notes" .items=${items} selected=${this.selected} @select=${this.#select}>
        <div slot="top" class="new">
          <ui-button type="button" variant="primary" @click=${this.#add}>New note</ui-button>
        </div>
        <ui-status-view
          slot="empty"
          kind="empty"
          heading=${this.notes.length === 0 ? 'No notes yet' : 'No note chosen'}
          message=${this.notes.length === 0 ? 'Write the first one of this workspace.' : 'Choose one in the list.'}
        ></ui-status-view>
        ${note ? keyed(note.id, this.#editor(note)) : nothing}
      </ui-list-detail>
    `;
  }

  #editor(note: Note) {
    return html`
      <form class="editor" @submit=${this.#save}>
        <div class="author">Written by ${note.author?.name || 'somebody'}</div>
        <ui-form-layout>
          <ui-text-field name="title" label="Title" .value=${note.title}></ui-text-field>
          <ui-textarea-field name="text" label="Text" rows="8" .value=${note.text}></ui-textarea-field>
          <ui-form-actions>
            <ui-button variant="primary">Save</ui-button>
            <ui-button type="button" danger @click=${() => this.#delete(note)}>Delete</ui-button>
          </ui-form-actions>
        </ui-form-layout>
      </form>
    `;
  }

  #select(event: CustomEvent<{ id: string }>) {
    // Only the list's own: a text field in the editor fires `select` too.
    if (event.target instanceof HTMLElement && event.target.localName === 'ui-list-detail') {
      this.selected = event.detail.id;
    }
  }

  async #load() {
    await this.#run(async () => {
      const { table, tenant } = this.#place;

      const { data, error } = await table
        .select('id, title, text, author:profiles (name)')
        .eq('tenant_id', tenant)
        .order('updated_at', { ascending: false });

      if (error) {
        throw new Error(error.message);
      }

      this.notes = data as unknown as Note[];
    });
  }

  async #add() {
    await this.#run(async () => {
      const { table, tenant } = this.#place;

      const { data, error } = await table
        .insert({ tenant_id: tenant, title: 'New note' })
        .select('id')
        .single();

      if (error) {
        throw new Error(error.message);
      }

      await this.#load();
      this.selected = data.id;
    });
  }

  async #save(event: SubmitEvent) {
    event.preventDefault();

    const data = new FormData(event.target as HTMLFormElement);

    await this.#run(async () => {
      const { error } = await this.#place.table
        .update({
          title: String(data.get('title')),
          text: String(data.get('text')),
          updated_at: new Date().toISOString(),
        })
        .eq('id', this.selected);

      if (error) {
        throw new Error(error.message);
      }

      await this.#load();
    });
  }

  async #delete(note: Note) {
    const answer = await this.#dialogs.confirm({
      critical: true,
      content: `Delete "${note.title || 'Untitled'}"?`,
      buttons: { confirm: 'Delete' },
    });

    if (answer.canceled) {
      return;
    }

    await this.#run(async () => {
      const { error } = await this.#place.table.delete().eq('id', note.id);

      if (error) {
        throw new Error(error.message);
      }

      this.selected = '';
      await this.#load();
    });
  }

  async #run(work: () => Promise<void>) {
    try {
      await work();
    } catch (error) {
      this.error = error instanceof Error ? error.message : String(error);
    }
  }
}
