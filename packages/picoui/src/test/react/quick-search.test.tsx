import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { QuickSearchElement, QuickSearchItem } from '../../main/index.js';
import { QuickSearch } from '../../main/react/index.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));

const items: QuickSearchItem[] = [{ id: 'home', label: 'Home', href: '#home' }, { id: 'boards', label: 'Boards' }];

const optionsOf = (
  search: QuickSearchElement,
) => [...search.shadowRoot!.querySelectorAll<HTMLElement>('[part="option"]')];

describe('QuickSearch', () => {
  it('sets the element\'s properties, and their defaults again when a prop goes', async () => {
    const load = async () => [];
    const { container, rerender } = render(
      <QuickSearch
        items={items}
        load={load}
        recent={['boards']}
        shortcut="/"
        placeholder="Pages"
        label="Find a page"
      />,
    );

    await act(settle);

    const search = container.firstElementChild as QuickSearchElement;

    expect([search.items, search.load, search.recent, search.shortcut, search.placeholder, search.label]).toEqual([
      items,
      load,
      ['boards'],
      '/',
      'Pages',
      'Find a page',
    ]);

    rerender(<QuickSearch anchor={document.body} appearance="dark" />);
    await act(settle);
    expect([search.anchor, search.appearance]).toEqual([document.body, 'dark']);

    rerender(<QuickSearch />);
    await act(settle);

    expect([search.items, search.load, search.recent, search.shortcut, search.placeholder, search.label]).toEqual([
      [],
      null,
      [],
      'Mod+K',
      '',
      '',
    ]);
    expect([search.anchor, search.appearance]).toEqual([null, 'default']);
  });

  it('sets `open` only when given, and calls `onToggle` with the element\'s', async () => {
    const onToggle = vi.fn();
    const { container, rerender } = render(<QuickSearch items={items} onToggle={onToggle} />);

    await act(settle);

    const search = container.firstElementChild as QuickSearchElement;

    act(() => {
      search.open = true;
      void search.shadowRoot;
    });
    rerender(<QuickSearch items={[...items]} onToggle={onToggle} />);
    await act(settle);

    expect(search.open).toBe(true);
    expect(onToggle).toHaveBeenLastCalledWith(true);

    rerender(<QuickSearch items={items} open={false} onToggle={onToggle} />);
    await act(settle);

    expect(search.open).toBe(false);
    expect(onToggle).toHaveBeenLastCalledWith(false);
  });

  it('lets the app\'s router take the chosen entry, only with `onSelect`', async () => {
    const onSelect = vi.fn();
    const { container } = render(<QuickSearch items={items} open onSelect={onSelect} />);

    await act(settle);

    const search = container.firstElementChild as QuickSearchElement;
    const events: Event[] = [];

    search.addEventListener('select', (event) => events.push(event));

    act(() => optionsOf(search)[0]!.click());

    expect(onSelect).toHaveBeenCalledWith('home', '#home');
    expect(events[0]!.defaultPrevented).toBe(true);
  });
});
