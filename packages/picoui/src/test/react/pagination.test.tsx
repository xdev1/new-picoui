import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { PaginationElement } from '../../main/index.js';
import { Pagination } from '../../main/react/index.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));

const propsOf = (
  { page, pageSize, total, pageSizeOptions, showRange, appearance, loading, label }: PaginationElement,
) => [
  page,
  pageSize,
  total,
  pageSizeOptions,
  showRange,
  appearance,
  loading,
  label,
];

describe('Pagination', () => {
  it('sets the element\'s properties, their defaults without them', async () => {
    const { container, rerender } = render(
      <Pagination
        page={2}
        pageSize={10}
        total={45}
        pageSizeOptions={[10, 20]}
        showRange
        appearance="compact"
        loading
        label="Orders"
      />,
    );

    await act(settle);

    const pagination = container.firstElementChild as PaginationElement;

    expect(propsOf(pagination)).toEqual([2, 10, 45, [10, 20], true, 'compact', true, 'Orders']);

    rerender(<Pagination className="pages" />);
    await act(settle);

    // The page and its size are kept: they are the user's while the app gives none.
    expect(propsOf(pagination)).toEqual([2, 10, 0, [], false, 'numbers', false, '']);
    expect(pagination.getAttribute('class')).toBe('pages');
  });

  it('tells the page and the page size the user chose', async () => {
    const onChange = vi.fn();
    const { container } = render(<Pagination page={1} pageSize={10} total={45} onChange={onChange} />);

    await act(settle);

    const pagination = container.firstElementChild as PaginationElement;
    const third = [...pagination.shadowRoot!.querySelectorAll<HTMLElement>('.page')][2]!;

    await act(() => third.click());

    expect(onChange).toHaveBeenCalledWith(3, 10);
    // The page is the app's, which did not change it.
    expect(pagination.page).toBe(1);
  });

  it('takes the user\'s choice itself where the app gives no page', async () => {
    const onChange = vi.fn();
    const { container } = render(<Pagination total={45} onChange={onChange} />);

    await act(settle);

    const pagination = container.firstElementChild as PaginationElement;

    await act(() => [...pagination.shadowRoot!.querySelectorAll<HTMLElement>('.page')][1]!.click());

    expect(onChange).toHaveBeenCalledWith(2, 25);
    expect(pagination.page).toBe(2);
  });
});
