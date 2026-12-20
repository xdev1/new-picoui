import { describe, expect, it, vi } from 'vitest';

import { createApiFiles } from '../../explorer/home/api-files.js';
import type { NavTreeElement, TextFieldElement } from '../../main/index.js';
import '../../main/ui/index.js';

describe('The home\'s API files', () => {
  it('lists the files of the three APIs in their folders, and shows the chosen one\'s source with its path', () => {
    const onChoose = vi.fn();
    const files = createApiFiles(onChoose);

    document.body.replaceChildren(files.element);

    const tree = files.element.querySelector<NavTreeElement>('ui-nav-tree')!;
    const shown = () => files.element.querySelector('.ui-explorer__files-content')!;
    const itemOf = (id: string) => tree.items.find((item) => item.id === id);

    expect(tree.headline).toBe('API');
    expect(tree.folders.map((folder) => folder.name)).toEqual(['Elements', 'Types', 'React', 'Vue']);
    expect([...new Set(tree.items.map((item) => item.folder))]).toEqual(['Elements', 'Types', 'React', 'Vue']);

    expect(itemOf('elements/badge-element')).toMatchObject({
      label: 'badge-element',
      folder: 'Elements',
      href: '#home/api/elements/badge-element',
      description: 'src/main/api/elements/badge-element.ts',
    });
    expect(itemOf('types/theme')?.folder).toBe('Types');
    expect(itemOf('react/elements')?.description).toBe('src/main/react/api/elements.ts');
    expect(itemOf('vue/elements')?.description).toBe('src/main/vue/api/elements.ts');

    // Without a choice: the first file.
    expect(tree.active).toBe(tree.items[0]!.id);

    files.choose('elements/badge-element');

    expect(tree.active).toBe('elements/badge-element');
    expect(shown().querySelector('ui-heading[level="1"]')!.textContent).toBe('badge-element.ts');
    expect(shown().querySelector('.ui-explorer__api-path')!.textContent).toBe('src/main/api/elements/badge-element.ts');
    expect(shown().querySelector('pre')!.textContent).toContain('declare class BadgeElement extends HTMLElement {');
    expect(shown().querySelector('pre span[style]')).not.toBeNull();
    expect(onChoose).not.toHaveBeenCalled();
  });

  it('searches the sources', () => {
    const onChoose = vi.fn();
    const files = createApiFiles(onChoose);

    document.body.replaceChildren(files.element);

    const tree = files.element.querySelector<NavTreeElement>('ui-nav-tree')!;
    const search = files.element.querySelector<TextFieldElement>('ui-text-field')!;

    search.value = 'declare class BadgeElement';
    search.dispatchEvent(new Event('input', { bubbles: true }));

    expect(tree.items.map((item) => item.id)).toEqual(['elements/badge-element']);

    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    expect(onChoose).toHaveBeenCalledWith('elements/badge-element');
    expect(CSS.highlights.get('ui-explorer-search')?.size).toBeGreaterThan(0);
  });
});
