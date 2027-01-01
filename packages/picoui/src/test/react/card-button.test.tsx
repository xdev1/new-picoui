import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { CardButtonElement } from '../../main/index.js';
import { CardButton } from '../../main/react/index.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));

const propsOf = ({ heading, description, href, disabled }: CardButtonElement) => [heading, description, href, disabled];

describe('CardButton', () => {
  it('sets the element\'s properties, their defaults without them, and renders its slots', async () => {
    const { container, rerender } = render(
      <CardButton
        heading="Members"
        description="Add people."
        href="/members"
        disabled
        icon={<i>*</i>}
        endContent={<b>2</b>}
      />,
    );

    await act(settle);

    const cardButton = container.firstElementChild as CardButtonElement;

    expect(propsOf(cardButton)).toEqual(['Members', 'Add people.', '/members', true]);
    expect(cardButton.querySelector('[slot="icon"] i')!.textContent).toBe('*');
    expect(cardButton.querySelector('[slot="end"] b')!.textContent).toBe('2');

    rerender(<CardButton title="A card button" />);
    await act(settle);

    expect(propsOf(cardButton)).toEqual(['', '', '', false]);
    expect(cardButton.querySelector('[slot]')).toBeNull();
    expect(cardButton.getAttribute('title')).toBe('A card button');
  });

  it('with `onNavigate`, the app\'s router navigates: the element\'s event is canceled', async () => {
    const onNavigate = vi.fn();
    const { container } = render(<CardButton heading="Members" href="/members" onNavigate={onNavigate} />);

    await act(settle);

    const cardButton = container.firstElementChild as CardButtonElement;
    const event = new CustomEvent('navigate', { detail: { href: '/members' }, cancelable: true });

    cardButton.dispatchEvent(event);

    expect(onNavigate).toHaveBeenCalledWith('/members');
    expect(event.defaultPrevented).toBe(true);
  });
});
