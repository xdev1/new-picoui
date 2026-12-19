import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { LinkElement } from '../../main/index.js';
import { Link } from '../../main/react/index.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('Link', () => {
  it('sets the element\'s href, target and rel, none without them, and renders its content', async () => {
    const { container, rerender } = render(<Link href="/boards" target="_blank" rel="noreferrer">Boards</Link>);

    await act(settle);

    const link = container.firstElementChild as LinkElement;

    expect([link.href, link.target, link.rel]).toEqual(['/boards', '_blank', 'noreferrer']);
    expect(link.textContent).toBe('Boards');

    rerender(
      <Link>
        <a href="/members">Members</a>
      </Link>,
    );
    await act(settle);

    expect([link.href, link.target, link.rel]).toEqual(['', '', '']);
    expect(link.querySelector('a')!.getAttribute('href')).toBe('/members');
  });

  it('onNavigate is the app\'s router: the element\'s event is canceled; without it, not', async () => {
    const onNavigate = vi.fn();
    const { container, rerender } = render(<Link href="/boards" onNavigate={onNavigate}>Boards</Link>);

    await act(settle);

    const link = container.firstElementChild as LinkElement;
    const navigate = () =>
      new CustomEvent('navigate', { detail: { href: '/boards' }, bubbles: true, cancelable: true });

    expect(link.dispatchEvent(navigate())).toBe(false);
    expect(onNavigate).toHaveBeenCalledWith('/boards');

    rerender(<Link href="/boards">Boards</Link>);
    await act(settle);

    expect(link.dispatchEvent(navigate())).toBe(true);
  });
});
