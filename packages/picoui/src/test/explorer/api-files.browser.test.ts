import { describe, expect, it, vi } from 'vitest';

import { createApiFiles } from '../../explorer/home/api-files.js';
import '../../explorer/home/home.css';
import type { NavTreeElement, TextFieldElement } from '../../main/index.js';
import '../../main/ui/index.js';

describe('The home\'s API files', () => {
  it('lists the files of the API in their folders as in the package, and shows the chosen one\'s source with its path', () => {
    const onChoose = vi.fn();
    const files = createApiFiles(onChoose);

    document.body.replaceChildren(files.element);

    const tree = files.element.querySelector<NavTreeElement>('ui-nav-tree')!;
    const shown = () => files.element.querySelector('.explorer__files-content')!;
    const itemOf = (id: string) => tree.items.find((item) => item.id === id);

    expect(tree.headline).toBe('API');
    // A folder per folder of the API, a subfolder in it per folder of its own.
    expect(tree.folders.map(({ name, folder }) => (folder === undefined ? name : `${folder} › ${name}`))).toEqual([
      'src/main/api',
      'src/main/api › data-table',
      'src/main/api › dialogs',
      'src/main/api › elements',
      'src/main/api › toasts',
      'src/main/react/api',
      'src/main/vue/api',
    ]);
    expect(tree.items.every((item) => item.group === undefined)).toBe(true);

    expect(itemOf('elements/badge-element')).toMatchObject({
      label: 'badge-element.ts',
      folder: 'elements',
      href: '#home/api/elements/badge-element',
      description: 'src/main/api/elements/badge-element.ts',
    });
    expect(itemOf('types/theme')).toMatchObject({ label: 'theme.ts', folder: 'src/main/api' });
    expect(itemOf('types/data-table/columns')?.folder).toBe('data-table');
    expect(itemOf('react/elements')?.description).toBe('src/main/react/api/elements.ts');
    expect(itemOf('vue/elements')?.description).toBe('src/main/vue/api/elements.ts');

    // Without a choice: the first file.
    expect(tree.active).toBe(tree.items[0]!.id);

    files.choose('elements/badge-element');

    expect(tree.active).toBe('elements/badge-element');
    expect(shown().querySelector('ui-heading[level="1"]')!.textContent).toBe('badge-element.ts');
    expect(shown().querySelector('.explorer__api-path')!.textContent).toBe('src/main/api/elements/badge-element.ts');
    expect(shown().querySelector('pre')!.textContent).toContain('declare class BadgeElement extends HTMLElement {');
    expect(shown().querySelector('pre span[style]')).not.toBeNull();

    // The lines' numbers, not part of the source's text.
    const lines = shown().querySelectorAll('pre .line');

    expect(getComputedStyle(lines[0]!, '::before').content).toBe('counter(explorer-api-line)');
    expect(getComputedStyle(lines[0]!, '::before').userSelect).toBe('none');
    expect(lines[0]!.textContent).toBe('import type { BadgeAppearance, BadgeTone } from \'../base.js\';');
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
    expect(CSS.highlights.get('explorer-search')?.size).toBeGreaterThan(0);
  });

  it('links the names of the API\'s declarations to them, and shows the place a hash names', () => {
    const files = createApiFiles(() => {});

    document.body.replaceChildren(files.element);

    const tree = files.element.querySelector<NavTreeElement>('ui-nav-tree')!;
    const shown = () => files.element.querySelector('.explorer__files-content')!;
    const current = () => shown().querySelector('[data-current]');

    files.choose('elements/badge-element');

    const links = [...shown().querySelectorAll<HTMLAnchorElement>('a.explorer__api-link')];

    // An imported type: its declaration in its own file.
    expect(links.find((link) => link.textContent === 'BadgeTone')?.getAttribute('href')).toBe(
      '#home/api/types/base/BadgeTone',
    );
    // A declaration's name is no link, but the place a link leads to.
    expect(shown().querySelector('[data-declaration="BadgeElement"]')?.tagName).toBe('SPAN');
    expect(links.find((link) => link.textContent === 'BadgeElement')?.getAttribute('href')).toBe(
      '#home/api/elements/badge-element/BadgeElement',
    );
    expect(current()).toBeNull();

    files.choose('types/base/BadgeTone');

    expect(tree.active).toBe('types/base');
    expect(current()?.textContent).toBe('BadgeTone');

    // Another place of the same file.
    files.choose('types/base/ButtonVariant');

    expect(current()?.textContent).toBe('ButtonVariant');
    expect(shown().querySelectorAll('[data-current]')).toHaveLength(1);
  });

  it('keeps a file\'s header while its source scrolls, with Back and Forward through the module\'s places', async () => {
    const files = createApiFiles(() => {});

    document.body.replaceChildren(files.element);
    files.element.style.height = '400px';

    const header = () => files.element.querySelector<HTMLElement>('.explorer__api-header')!;
    const stepOf = (step: string) =>
      files.element.querySelector<HTMLElement & { disabled: boolean }>(`[data-step="${step}"]`)!;
    const content = files.element.querySelector<HTMLElement>('.explorer__files-content')!;
    const moved = () =>
      new Promise((resolve) => navigation.addEventListener('currententrychange', resolve, { once: true }));
    const start = location.href;

    files.choose('types/base');

    expect(getComputedStyle(header()).position).toBe('sticky');
    content.scrollTop = 600;
    expect(Math.round(header().getBoundingClientRect().top)).toBe(Math.round(content.getBoundingClientRect().top));

    // Before the module's places: no step back, which the pointer shows.
    expect(stepOf('back').disabled).toBe(true);
    expect(getComputedStyle(stepOf('back').shadowRoot!.querySelector('button')!).cursor).toBe('not-allowed');
    expect(stepOf('forward').disabled).toBe(true);

    history.pushState(null, '', '#home/api/types/base');
    history.pushState(null, '', '#home/api/types/menu');

    expect(stepOf('back').disabled).toBe(false);
    expect(stepOf('forward').disabled).toBe(true);

    const back = moved();

    stepOf('back').click();
    await back;

    expect(location.hash).toBe('#home/api/types/base');
    expect(stepOf('forward').disabled).toBe(false);

    // A file shown anew has the steps of where the history is.
    files.choose('types/menu');

    expect(stepOf('back').disabled).toBe(true);
    expect(stepOf('forward').disabled).toBe(false);

    history.replaceState(null, '', start);
  });
});
