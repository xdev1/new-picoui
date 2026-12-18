import { act, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { HeadingElement, TextElement } from '../../main/index.js';
import { Heading, Text } from '../../main/react/index.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('Heading and Text', () => {
  it('set the level and the size, the default without one, and render their content', async () => {
    const { container, rerender } = render(
      <>
        <Heading level={1}>Board</Heading>
        <Text size="small">Last changed today.</Text>
      </>,
    );

    await act(settle);

    const heading = container.children[0] as HeadingElement;
    const text = container.children[1] as TextElement;

    expect([heading.localName, heading.level, heading.textContent]).toEqual([
      expect.stringMatching(/^internal-heading-\d+$/),
      1,
      'Board',
    ]);
    expect([text.localName, text.size, text.textContent]).toEqual([
      expect.stringMatching(/^internal-text-\d+$/),
      'small',
      'Last changed today.',
    ]);

    rerender(
      <>
        <Heading>Board</Heading>
        <Text>Last changed today.</Text>
      </>,
    );
    await act(settle);

    expect([heading.level, text.size]).toEqual([2, 'medium']);
  });
});
