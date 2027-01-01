import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { ListDetailElement } from '../../main/index.js';
import type { ListDetailItem } from '../../main/react/index.js';
import { ListDetail } from '../../main/react/index.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));

const items: readonly ListDetailItem[] = [
  { id: 'a', label: 'Anna' },
  { id: 'b', label: 'Ben', content: <em>Ben himself</em> },
];

const entryOf = (list: ListDetailElement, id: string) =>
  list.shadowRoot!.querySelector<HTMLElement>(`[data-id="${id}"]`)!;

describe('ListDetail', () => {
  it('sets the element\'s properties, places the slots and reports the user\'s choice', async () => {
    const onSelect = vi.fn();

    const { container } = render(
      <ListDetail
        items={items}
        label="People"
        listWidth="10em"
        selected="a"
        topContent="Search"
        emptyContent="Nothing"
        onSelect={onSelect}
      >
        <p>Anna's page</p>
      </ListDetail>,
    );

    await act(settle);

    const list = container.firstElementChild as ListDetailElement;

    expect([list.items, list.label, list.listWidth, list.selected]).toEqual([items, 'People', '10em', 'a']);
    expect(list.querySelector('[slot="top"]')!.textContent).toBe('Search');
    expect(list.querySelector('[slot="empty"]')!.textContent).toBe('Nothing');
    expect(list.querySelector('em')!.textContent).toBe('Ben himself');

    act(() => entryOf(list, 'b').click());

    expect(onSelect.mock.calls).toEqual([['b']]);
  });

  it('tells the width the user gave the list', async () => {
    const onResize = vi.fn();
    const { container } = render(<ListDetail items={items} resizable onResize={onResize} />);

    await act(settle);

    const list = container.firstElementChild as ListDetailElement;

    expect(list.resizable).toBe(true);

    act(() => {
      list.listWidth = '25em';
      list.dispatchEvent(new Event('resize'));
    });

    expect(onResize).toHaveBeenCalledWith('25em');
  });

  it('keeps the user\'s choice without `selected`; a `select` of its content is not its own', async () => {
    const onSelect = vi.fn();
    const { container } = render(
      <ListDetail items={items} onSelect={onSelect}>
        <input />
      </ListDetail>,
    );

    await act(settle);

    const list = container.firstElementChild as ListDetailElement;

    act(() => entryOf(list, 'a').click());
    list.querySelector('input')!.dispatchEvent(new Event('select', { bubbles: true }));

    expect(list.selected).toBe('a');
    expect(onSelect.mock.calls).toEqual([['a']]);
  });
});
