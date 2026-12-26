import { act, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { AvatarElement } from '../../main/index.js';
import { Avatar } from '../../main/react/index.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));

const propsOf = ({ name, src, size, shape }: AvatarElement) => [name, src, size, shape];

describe('Avatar', () => {
  it('sets the element\'s properties, their defaults without them, and renders its children into it', async () => {
    const { container, rerender } = render(
      <Avatar name="Priya Nair" src="/priya.jpg" size="large" shape="square">
        <b>#</b>
      </Avatar>,
    );

    await act(settle);

    const avatar = container.firstElementChild as AvatarElement;

    expect(propsOf(avatar)).toEqual(['Priya Nair', '/priya.jpg', 'large', 'square']);
    expect(avatar.querySelector('b')!.textContent).toBe('#');

    rerender(<Avatar title="Somebody" />);
    await act(settle);

    expect(propsOf(avatar)).toEqual(['', '', 'medium', 'circle']);
    expect(avatar.getAttribute('title')).toBe('Somebody');
  });
});
