import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { createSpecs } from '../../explorer/home/specs.js';
import '../../explorer/home/home.css';
import type { NavTreeElement, TextFieldElement } from '../../main/index.js';
import '../../main/ui/index.js';

describe('The home\'s specs', () => {
  it('lists the files of notes and of the API in their folders, and shows the chosen one\'s source with its path', () => {
    const onChoose = vi.fn();
    const files = createSpecs(onChoose);

    document.body.replaceChildren(files.element);

    const tree = files.element.querySelector<NavTreeElement>('ui-nav-tree')!;
    const shown = () => files.element.querySelector('.explorer__files-content')!;
    const itemOf = (id: string) => tree.items.find((item) => item.id === id);

    expect(tree.headline).toBe('Specs');
    // "General", a folder per folder of the API with a subfolder per folder of its own (one per element),
    // "Internal" with a subfolder per part.
    const folders = tree.folders.map(({ name, folder }) => (folder === undefined ? name : `${folder} › ${name}`));

    expect(folders.filter((name) => !name.startsWith('src/main/api › elements/'))).toEqual([
      'General',
      'src/main/api',
      'src/main/api › common',
      'src/main/api › dialogs',
      'src/main/api › toasts',
      'src/main/react/api',
      'src/main/vue/api',
      'Internal',
      'Internal › combo',
      'Internal › date-picker',
      'Internal › menu',
    ]);
    expect(folders).toContain('src/main/api › elements/badge');
    expect(folders).toContain('src/main/api › elements/data-table');
    expect(tree.items.every((item) => item.group === undefined)).toBe(true);

    expect(itemOf('elements/badge/badge-element')).toMatchObject({
      label: 'badge-element.ts',
      folder: 'elements/badge',
      href: '#home/specs/elements/badge/badge-element',
      description: 'src/main/api/elements/badge/badge-element.ts',
    });
    // An element's notes first in its folder, beside its declaration.
    expect(tree.items.filter((item) => item.folder === 'elements/badge').map((item) => item.label)).toEqual([
      'about.md',
      'badge-element.ts',
    ]);
    expect(tree.items.slice(0, 2).map((item) => [item.id, item.label, item.folder])).toEqual([
      ['package', 'AGENTS.md', 'General'],
      ['conventions', 'CONVENTIONS.md', 'General'],
    ]);
    expect(itemOf('internal/menu/about')?.description).toBe('src/main/components/shared/menu/about.md');
    expect(tree.items.some((item) => item.description?.endsWith('CLAUDE.md'))).toBe(false);
    expect(itemOf('types/theme')).toMatchObject({ label: 'theme.ts', folder: 'common' });
    expect(itemOf('elements/data-table/columns')?.folder).toBe('elements/data-table');
    expect(itemOf('react/elements')?.description).toBe('src/main/react/api/elements.ts');
    expect(itemOf('vue/elements')?.description).toBe('src/main/vue/api/elements.ts');

    // Without a choice: the first file.
    expect(tree.active).toBe('package');

    // A file of notes: its title in the header, its text below.
    files.choose('elements/tooltip/about');

    expect(shown().querySelector('ui-heading[level="1"]')!.textContent).toBe('The tooltip');
    expect(shown().querySelector('.explorer__api-path code')!.textContent).toBe(
      'src/main/api/elements/tooltip/about.md',
    );
    // Its number of lines, after its path.
    expect(shown().querySelector('.explorer__api-path')!.textContent).toMatch(/^\S+ · \d+ lines$/);
    expect(shown().querySelectorAll('ui-heading[level="1"]')).toHaveLength(1);

    files.choose('elements/badge/badge-element');

    expect(tree.active).toBe('elements/badge/badge-element');
    expect(shown().querySelector('ui-heading[level="1"]')!.textContent).toBe('badge-element.ts');
    expect(shown().querySelector('.explorer__api-path')!.textContent).toBe(
      `src/main/api/elements/badge/badge-element.ts · ${shown().querySelectorAll('pre .line').length} lines`,
    );
    expect(shown().querySelector('pre')!.textContent).toContain('declare class BadgeElement extends HTMLElement {');
    expect(shown().querySelector('pre span[style]')).not.toBeNull();

    // The lines' numbers, not part of the source's text.
    const lines = shown().querySelectorAll('pre .line');

    expect(getComputedStyle(lines[0]!, '::before').content).toBe('counter(explorer-api-line)');
    expect(getComputedStyle(lines[0]!, '::before').userSelect).toBe('none');
    expect(lines[0]!.textContent).toBe('export type { BadgeAppearance, BadgeElement, BadgeTone };');
    expect(onChoose).not.toHaveBeenCalled();

    // A click in the list: the file, and nothing for a frame around it (the home's takes `navigate` as its own).
    const outside = vi.fn();

    document.body.addEventListener('navigate', outside);
    onTestFinished(() => document.body.removeEventListener('navigate', outside));

    tree.dispatchEvent(
      new CustomEvent('navigate', {
        detail: { id: 'elements/button/about', href: '' },
        bubbles: true,
        composed: true,
        cancelable: true,
      }),
    );

    expect(shown().querySelector('ui-heading[level="1"]')!.textContent).toBe('The button');
    expect(onChoose).toHaveBeenCalledWith('elements/button/about');
    expect(outside).not.toHaveBeenCalled();
  });

  it('searches the notes and the sources: the files with every word, their places counted and marked', () => {
    const files = createSpecs(() => {});

    document.body.replaceChildren(files.element);

    const tree = files.element.querySelector<NavTreeElement>('ui-nav-tree')!;
    const search = files.element.querySelector<TextFieldElement>('ui-text-field')!;
    const nothing = files.element.querySelector<HTMLElement>('ui-status-view')!;
    const all = tree.items.length;

    const type = (text: string) => {
      search.value = text;
      search.dispatchEvent(new Event('input', { bubbles: true }));
    };

    type('position-try-fallbacks');

    expect(tree.items.map((item) => item.id)).toContain('elements/tooltip/about');
    expect(tree.items.length).toBeLessThan(all);
    expect(tree.items.every((item) => item.folder === undefined && Number(item.badge?.text) > 0)).toBe(true);

    type('no-such-word-anywhere');
    expect(tree.items).toEqual([]);
    expect(nothing.hidden).toBe(false);
    expect(CSS.highlights.has('explorer-search')).toBe(false);

    type('');
    expect(tree.items).toHaveLength(all);
    expect(nothing.hidden).toBe(true);
  });

  it('finds a source and shows the first file found on Enter', () => {
    const onChoose = vi.fn();
    const files = createSpecs(onChoose);

    document.body.replaceChildren(files.element);

    const tree = files.element.querySelector<NavTreeElement>('ui-nav-tree')!;
    const search = files.element.querySelector<TextFieldElement>('ui-text-field')!;

    search.value = 'export type { BadgeAppearance, BadgeElement, BadgeTone }';
    search.dispatchEvent(new Event('input', { bubbles: true }));

    // Every word, anywhere in a file: also the package's notes, whose example has them.
    expect(tree.items.map((item) => item.id)).toContain('elements/badge/badge-element');

    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    expect(onChoose).toHaveBeenCalledWith(tree.items[0]!.id);
    expect(CSS.highlights.get('explorer-search')?.size).toBeGreaterThan(0);
  });

  it('links the names of the API\'s declarations to them, and shows the place a hash names', () => {
    const files = createSpecs(() => {});

    document.body.replaceChildren(files.element);

    const tree = files.element.querySelector<NavTreeElement>('ui-nav-tree')!;
    const shown = () => files.element.querySelector('.explorer__files-content')!;
    const current = () => shown().querySelector('[data-current]');

    files.choose('elements/badge/badge-element');

    const links = [...shown().querySelectorAll<HTMLAnchorElement>('a.explorer__api-link')];

    // A type of the file: its declaration below.
    expect(links.find((link) => link.textContent === 'BadgeTone')?.getAttribute('href')).toBe(
      '#home/specs/elements/badge/badge-element/BadgeTone',
    );
    // A declaration's name is no link, but the place a link leads to.
    expect(shown().querySelector('[data-declaration="BadgeElement"]')?.tagName).toBe('SPAN');
    expect(links.find((link) => link.textContent === 'BadgeElement')?.getAttribute('href')).toBe(
      '#home/specs/elements/badge/badge-element/BadgeElement',
    );
    expect(current()).toBeNull();

    files.choose('elements/badge/badge-element/BadgeTone');

    expect(tree.active).toBe('elements/badge/badge-element');
    expect(current()?.textContent).toBe('BadgeTone');

    // Another place of the same file.
    files.choose('elements/badge/badge-element/BadgeAppearance');

    expect(current()?.textContent).toBe('BadgeAppearance');
    expect(shown().querySelectorAll('[data-current]')).toHaveLength(1);
  });

  it('keeps a file\'s header while its source scrolls', () => {
    const files = createSpecs(() => {});

    document.body.replaceChildren(files.element);
    files.element.style.height = '400px';

    const header = () => files.element.querySelector<HTMLElement>('.explorer__api-header')!;
    const content = files.element.querySelector<HTMLElement>('.explorer__files-content')!;

    files.choose('types/theme');

    expect(getComputedStyle(header()).position).toBe('sticky');
    content.scrollTop = 600;
    expect(Math.round(header().getBoundingClientRect().top)).toBe(Math.round(content.getBoundingClientRect().top));
    // Back and Forward are the home's frame's.
    expect(files.element.querySelector('ui-button')).toBeNull();
  });
});
