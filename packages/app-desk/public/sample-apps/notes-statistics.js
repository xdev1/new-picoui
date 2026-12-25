// A sample app that needs another one: `/sample-apps/notes-statistics.js`. Plain JavaScript, no build.
// It reads the table of Notes; the database's rules give it the notes of the user's workspace only.

export { element, manifest };

/** A line icon as a CSS image, which the shell draws in the color of its place. */
const iconOf = (content) =>
  `url("data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.75" `
        + `stroke-linecap="round" stroke-linejoin="round">${content}</svg>`,
    )
  }")`;

const manifest = {
  id: 'notes-statistics',
  name: 'Notes statistics',
  description: 'How many notes each member of the workspace wrote.',
  icon: iconOf(
    '<path d="M3 13a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM15 9a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1zM9 5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1zM4 20h14"/>',
  ),
  dependencies: ['notes'],
};

class element extends HTMLElement {
  /** Set by the shell before the element is connected. */
  host = null;

  connectedCallback() {
    // The numbers follow Notes: an event of it, by any user, counts again.
    this.endEvents = this.host.events.subscribe('notes.*', () => void this.count());
    void this.count();
  }

  disconnectedCallback() {
    this.endEvents?.();
  }

  async count() {
    const heading = document.createElement('h2');
    const list = document.createElement('ul');

    heading.textContent = `Notes in ${this.host.tenant.name}`;
    this.style.cssText = 'display: block; padding: 1.5rem; font-family: system-ui, sans-serif';
    this.replaceChildren(heading, list);

    const { data, error } = await this.host.supabase
      .from('notes_notes')
      .select('author:profiles (name)')
      .eq('tenant_id', this.host.tenant.id);

    if (error) {
      list.replaceWith(error.message);
      return;
    }

    const counts = Map.groupBy(data, (note) => note.author?.name || 'somebody');

    if (counts.size === 0) {
      list.replaceWith('No notes yet.');
    }

    for (const [author, notes] of counts) {
      const item = document.createElement('li');

      item.textContent = `${author}: ${notes.length}`;
      list.append(item);
    }
  }
}
