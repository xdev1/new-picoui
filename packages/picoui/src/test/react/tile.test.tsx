import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { TileElement } from '../../main/index.js';
import { Tile } from '../../main/react/index.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));

const propsOf = ({ heading, description, href, disabled }: TileElement) => [heading, description, href, disabled];

describe('Tile', () => {
  it('sets the element\'s properties, their defaults without them, and renders its slots', async () => {
    const { container, rerender } = render(
      <Tile heading="Members" description="Add people." href="/members" disabled icon={<i>*</i>} end={<b>2</b>} />,
    );

    await act(settle);

    const tile = container.firstElementChild as TileElement;

    expect(propsOf(tile)).toEqual(['Members', 'Add people.', '/members', true]);
    expect(tile.querySelector('[slot="icon"] i')!.textContent).toBe('*');
    expect(tile.querySelector('[slot="end"] b')!.textContent).toBe('2');

    rerender(<Tile title="A tile" />);
    await act(settle);

    expect(propsOf(tile)).toEqual(['', '', '', false]);
    expect(tile.querySelector('[slot]')).toBeNull();
    expect(tile.getAttribute('title')).toBe('A tile');
  });

  it('with `onNavigate`, the app\'s router navigates: the element\'s event is canceled', async () => {
    const onNavigate = vi.fn();
    const { container } = render(<Tile heading="Members" href="/members" onNavigate={onNavigate} />);

    await act(settle);

    const tile = container.firstElementChild as TileElement;
    const event = new CustomEvent('navigate', { detail: { href: '/members' }, cancelable: true });

    tile.dispatchEvent(event);

    expect(onNavigate).toHaveBeenCalledWith('/members');
    expect(event.defaultPrevented).toBe(true);
  });
});
