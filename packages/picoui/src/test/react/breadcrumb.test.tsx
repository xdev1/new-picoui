import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { BreadcrumbElement } from '../../main/index.js';
import { Breadcrumb } from '../../main/react/index.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('Breadcrumb', () => {
  it('an entry\'s text is the element\'s, React content is in the entry\'s slot', async () => {
    const items = [{ label: 'Boards', href: '/boards' }, { label: <em>Supervisory Board</em> }];
    const { container, rerender } = render(<Breadcrumb items={items} label="Path" compact />);

    await act(settle);

    const breadcrumb = container.firstElementChild as BreadcrumbElement;
    const set = breadcrumb.items;

    expect(set).toEqual([{ label: 'Boards', href: '/boards' }, { label: '' }]);
    expect([breadcrumb.label, breadcrumb.compact]).toEqual(['Path', true]);
    expect(breadcrumb.querySelector('[slot="item-1"]')!.textContent).toBe('Supervisory Board');
    expect(breadcrumb.querySelector('[slot="item-0"]')).toBeNull();

    // The same entries again: no change of the element.
    rerender(<Breadcrumb items={[{ label: 'Boards', href: '/boards' }, { label: <em>Supervisory Board</em> }]} />);
    await act(settle);

    expect(breadcrumb.items).toBe(set);
    expect([breadcrumb.label, breadcrumb.compact]).toEqual(['', false]);
  });

  it('onNavigate is the app\'s router: the element\'s event is canceled; without it, not', async () => {
    const onNavigate = vi.fn();
    const items = [{ label: 'Boards', href: '/boards' }, { label: 'Supervisory Board' }];
    const { container, rerender } = render(<Breadcrumb items={items} onNavigate={onNavigate} />);

    await act(settle);

    const breadcrumb = container.firstElementChild as BreadcrumbElement;
    const navigate = () =>
      new CustomEvent('navigate', { detail: { href: '/boards' }, bubbles: true, cancelable: true });

    expect(breadcrumb.dispatchEvent(navigate())).toBe(false);
    expect(onNavigate).toHaveBeenCalledWith('/boards');

    rerender(<Breadcrumb items={items} />);
    await act(settle);

    expect(breadcrumb.dispatchEvent(navigate())).toBe(true);
  });
});
