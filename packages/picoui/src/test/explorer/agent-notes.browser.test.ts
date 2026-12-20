import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { createAgentNotes } from '../../explorer/home/agent-notes.js';
import type { NavTreeElement, TextFieldElement } from '../../main/index.js';
import '../../main/ui/index.js';

describe('The home\'s agent notes', () => {
  it('lists every file of notes, the package\'s first, and shows the chosen one with its path', () => {
    const onChoose = vi.fn();
    const pages = [
      { id: 'buttons', label: 'Buttons', href: '#buttons', folder: 'Actions' },
      { id: 'tooltip', label: 'Tooltip', href: '#tooltip', folder: 'Feedback' },
    ];
    const notes = createAgentNotes(pages, onChoose);

    document.body.replaceChildren(notes.element);

    const tree = notes.element.querySelector<NavTreeElement>('ui-nav-tree')!;
    const shown = () => notes.element.querySelector('.ui-explorer__files-content')!;

    expect(tree.items.slice(0, 2).map((item) => item.description)).toEqual(['AGENTS.md', 'CONVENTIONS.md']);
    expect(tree.items.slice(0, 2).map((item) => [item.label, item.folder])).toEqual([
      ['Package', 'General'],
      ['Conventions', 'General'],
    ]);

    const groupOf = (id: string) => tree.items.find((item) => item.id === id)?.folder;

    // A component's file in its page's folder; the parts in `shared/` and what is on no page: "Internal".
    expect([groupOf('button'), groupOf('tooltip'), groupOf('shared-menu'), groupOf('app-root')]).toEqual([
      'Actions',
      'Feedback',
      'Internal',
      'App',
    ]);
    expect(tree.items.find((item) => item.id === 'tooltip')?.label).toBe('Tooltip');
    expect(tree.folders.map((folder) => folder.name)).toEqual(['General', 'Actions', 'Feedback', 'App', 'Internal']);
    expect(tree.items.map((item) => item.description)).toContain('src/main/components/tooltip/AGENTS.md');
    expect(tree.items.some((item) => item.description?.endsWith('CLAUDE.md'))).toBe(false);
    expect(shown().querySelector('code')!.textContent).toBe('AGENTS.md');

    notes.choose('tooltip');

    expect(tree.active).toBe('tooltip');
    expect(shown().querySelector('ui-heading[level="1"]')!.textContent).toBe('The tooltip');
    expect(shown().querySelector('code')!.textContent).toBe('src/main/components/tooltip/AGENTS.md');
    expect(onChoose).not.toHaveBeenCalled();

    // A click in the list: the file, and nothing for a frame around it (the home's takes `navigate` as its own).
    const outside = vi.fn();

    document.body.addEventListener('navigate', outside);
    onTestFinished(() => document.body.removeEventListener('navigate', outside));

    tree.dispatchEvent(
      new CustomEvent('navigate', {
        detail: { id: 'button', href: '' },
        bubbles: true,
        composed: true,
        cancelable: true,
      }),
    );

    expect(shown().querySelector('ui-heading[level="1"]')!.textContent).toBe('The button');
    expect(onChoose).toHaveBeenCalledWith('button');
    expect(outside).not.toHaveBeenCalled();
  });

  it('searches the notes: the files with every word, their places counted and marked in the shown file', async () => {
    const onChoose = vi.fn();
    const notes = createAgentNotes([], onChoose);

    document.body.replaceChildren(notes.element);

    const tree = notes.element.querySelector<NavTreeElement>('ui-nav-tree')!;
    const search = notes.element.querySelector<TextFieldElement>('ui-text-field')!;
    const nothing = notes.element.querySelector<HTMLElement>('ui-status-view')!;
    const all = tree.items.length;

    const type = (text: string) => {
      search.value = text;
      search.dispatchEvent(new Event('input', { bubbles: true }));
    };

    type('position-try-fallbacks');

    const found = tree.items.map((item) => item.id);

    expect(found).toContain('tooltip');
    expect(found.length).toBeLessThan(all);
    expect(tree.items.every((item) => item.folder === undefined && Number(item.badge?.text) > 0)).toBe(true);

    // Enter: the first file found, its places marked.
    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    expect(onChoose).toHaveBeenCalledWith(found[0]);
    expect(CSS.highlights.get('ui-explorer-search')?.size).toBeGreaterThan(0);

    type('no-such-word-anywhere');
    expect(tree.items).toEqual([]);
    expect(nothing.hidden).toBe(false);
    expect(CSS.highlights.has('ui-explorer-search')).toBe(false);

    type('');
    expect(tree.items).toHaveLength(all);
    expect(nothing.hidden).toBe(true);
  });
});
