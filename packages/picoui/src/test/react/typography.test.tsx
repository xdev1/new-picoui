import { act, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { HeadingElement, TextElement } from '../../main/index.js';
import { Heading, Text } from '../../main/react/index.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('Heading and Text', () => {
  it('set the level, the size and the tone, the default without one, and render their content', async () => {
    const { container, rerender } = render(
      <>
        <Heading level={1} size={3}>Board</Heading>
        <Text size="small" tone="muted">Last changed today.</Text>
      </>,
    );

    await act(settle);

    const heading = container.children[0] as HeadingElement;
    const text = container.children[1] as TextElement;

    expect([heading.localName, heading.level, heading.size, heading.textContent]).toEqual([
      expect.stringMatching(/^internal-heading-\d+$/),
      1,
      3,
      'Board',
    ]);
    expect([text.localName, text.size, text.tone, text.textContent]).toEqual([
      expect.stringMatching(/^internal-text-\d+$/),
      'small',
      'muted',
      'Last changed today.',
    ]);

    rerender(
      <>
        <Heading>Board</Heading>
        <Text>Last changed today.</Text>
      </>,
    );
    await act(settle);

    expect([heading.level, heading.size, text.size, text.tone]).toEqual([2, null, 'medium', 'neutral']);
  });
});
