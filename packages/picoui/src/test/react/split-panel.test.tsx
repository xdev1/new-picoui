import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { SplitPanelElement } from '../../main/index.js';
import { SplitPanel } from '../../main/react/index.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('SplitPanel', () => {
  it('sets the element\'s properties, and renders the panes\' content into their slots', async () => {
    const { container } = render(
      <SplitPanel
        position="15em"
        min="10em"
        primary="end"
        startContent={<nav>Tree</nav>}
        endContent={<main>Table</main>}
      />,
    );

    await act(settle);

    const panel = container.firstElementChild as SplitPanelElement;

    expect([panel.position, panel.min, panel.max, panel.primary]).toEqual(['15em', '10em', '', 'end']);
    expect([...panel.children].map((child) => [child.slot, child.textContent])).toEqual([
      ['start', 'Tree'],
      ['end', 'Table'],
    ]);
  });

  it('sets `position` only when given, and tells the user\'s moves with the element\'s position', async () => {
    const onInput = vi.fn();
    const onChange = vi.fn();
    const onToggle = vi.fn();
    const { container, rerender } = render(<SplitPanel onInput={onInput} onChange={onChange} onToggle={onToggle} />);

    await act(settle);

    const panel = container.firstElementChild as SplitPanelElement;

    act(() => {
      panel.position = '200px';
      panel.dispatchEvent(new Event('input'));
      panel.dispatchEvent(new Event('change'));
      panel.dispatchEvent(new Event('toggle'));
    });

    expect(onInput).toHaveBeenCalledWith('200px');
    expect(onChange).toHaveBeenCalledWith('200px');
    expect(onToggle).toHaveBeenCalledWith(false);

    rerender(<SplitPanel label="Resize the tree" />);
    await act(settle);

    // Not given: where the user put the divider stays.
    expect(panel.position).toBe('200px');

    rerender(<SplitPanel position="30%" />);
    await act(settle);

    expect(panel.position).toBe('30%');
  });

  it('does not take a field\'s `change` in a pane for its own', async () => {
    const onChange = vi.fn();
    const { container } = render(<SplitPanel onChange={onChange} startContent={<input />} />);

    await act(settle);

    container.querySelector('input')!.dispatchEvent(new Event('change', { bubbles: true }));

    expect(onChange).not.toHaveBeenCalled();
  });
});
