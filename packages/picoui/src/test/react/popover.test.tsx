import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { PopoverElement } from '../../main/index.js';
import { Popover } from '../../main/react/index.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('Popover', () => {
  it('sets the element\'s label, and renders the trigger and the content', async () => {
    const { container } = render(
      <Popover label="Filters" content={<b>Status</b>}>
        <button type="button">Filters</button>
      </Popover>,
    );

    await act(settle);

    const popover = container.firstElementChild as PopoverElement;

    expect(popover.label).toBe('Filters');
    expect([...popover.children].map((child) => [child.slot, child.textContent])).toEqual([
      ['', 'Filters'],
      ['content', 'Status'],
    ]);
  });

  it('sets `open` only when given, and calls `onToggle` with the element\'s', async () => {
    const onToggle = vi.fn();
    const { container, rerender } = render(
      <Popover onToggle={onToggle} content="…">
        <button type="button">Filters</button>
      </Popover>,
    );

    await act(settle);

    const popover = container.firstElementChild as PopoverElement;

    act(() => {
      popover.open = true;
    });
    rerender(
      <Popover onToggle={onToggle} content="… …">
        <button type="button">Filters</button>
      </Popover>,
    );
    await act(settle);

    // Not given: what the element has stays.
    expect(popover.open).toBe(true);

    rerender(
      <Popover open={false} onToggle={onToggle} content="…">
        <button type="button">Filters</button>
      </Popover>,
    );
    await act(settle);

    expect(popover.open).toBe(false);

    act(() => {
      popover.open = true;
      popover.dispatchEvent(new Event('toggle'));
    });

    expect(onToggle).toHaveBeenLastCalledWith(true);
  });
});
