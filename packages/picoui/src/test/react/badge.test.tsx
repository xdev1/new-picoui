import { act, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { BadgeElement } from '../../main/index.js';
import { Badge } from '../../main/react/index.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('Badge', () => {
  it('sets the element\'s tone, neutral without one, and renders its content', async () => {
    const { container, rerender } = render(<Badge tone="danger">Overdue</Badge>);

    await act(settle);

    const badge = container.firstElementChild as BadgeElement;

    expect(badge.tone).toBe('danger');
    expect(badge.textContent).toBe('Overdue');

    rerender(<Badge>Draft</Badge>);
    await act(settle);

    expect(badge.tone).toBe('neutral');
    expect(badge.textContent).toBe('Draft');
  });
});
