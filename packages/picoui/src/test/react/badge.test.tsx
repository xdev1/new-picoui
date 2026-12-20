import { act, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { BadgeElement } from '../../main/index.js';
import { Badge } from '../../main/react/index.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('Badge', () => {
  it('sets the element\'s tone and appearance, neutral and filled without them, and renders its content', async () => {
    const { container, rerender } = render(<Badge tone="danger" appearance="outlined">Overdue</Badge>);

    await act(settle);

    const badge = container.firstElementChild as BadgeElement;

    expect([badge.tone, badge.appearance]).toEqual(['danger', 'outlined']);
    expect(badge.textContent).toBe('Overdue');

    rerender(<Badge>Draft</Badge>);
    await act(settle);

    expect([badge.tone, badge.appearance]).toEqual(['neutral', 'filled']);
    expect(badge.textContent).toBe('Draft');
  });
});
