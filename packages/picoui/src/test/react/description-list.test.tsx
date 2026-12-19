import { act, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { DescriptionListItemElement } from '../../main/index.js';
import { DescriptionList, DescriptionListItem } from '../../main/react/index.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('DescriptionList', () => {
  it('renders its items as the list\'s children, each with its label and its value', async () => {
    const { container, rerender } = render(
      <DescriptionList>
        <DescriptionListItem label="Status">
          <b>Planned</b>
        </DescriptionListItem>
        <DescriptionListItem label="Room">Berlin</DescriptionListItem>
      </DescriptionList>,
    );

    await act(settle);

    const items = [...container.firstElementChild!.children] as DescriptionListItemElement[];

    expect(items.map((item) => [item.label, item.textContent])).toEqual([['Status', 'Planned'], ['Room', 'Berlin']]);

    rerender(
      <DescriptionList>
        <DescriptionListItem>Planned</DescriptionListItem>
      </DescriptionList>,
    );
    await act(settle);

    expect((container.firstElementChild!.firstElementChild as DescriptionListItemElement).label).toBe('');
  });
});
