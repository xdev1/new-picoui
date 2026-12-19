import { act, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { CardElement } from '../../main/index.js';
import { Card } from '../../main/react/index.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('Card', () => {
  it('sets the element\'s heading, and renders the actions, the footer and the content', async () => {
    const { container, rerender } = render(
      <Card heading="Next meetings" actions={<b>6</b>} footer={<i>All meetings</i>}>
        <p>Content</p>
      </Card>,
    );

    await act(settle);

    const card = container.firstElementChild as CardElement;

    expect(card.heading).toBe('Next meetings');
    expect([...card.children].map((child) => [child.slot, child.textContent])).toEqual([
      ['actions', '6'],
      ['footer', 'All meetings'],
      ['', 'Content'],
    ]);

    rerender(
      <Card>
        <p>Content</p>
      </Card>,
    );
    await act(settle);

    expect(card.heading).toBe('');
    expect([...card.children].map((child) => child.slot)).toEqual(['']);
  });
});
