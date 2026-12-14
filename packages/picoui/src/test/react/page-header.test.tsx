import { act, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { PageHeaderElement } from '../../main/index.js';
import { PageHeader } from '../../main/react/index.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('PageHeader', () => {
  it('sets the element\'s heading and subheading, and renders the badges and the actions into their slots', async () => {
    const { container, rerender } = render(
      <PageHeader heading="Supervisory Board" subheading="Acme AG" badges={<b>Active</b>} actions={<i>Edit</i>} />,
    );

    await act(settle);

    const header = container.firstElementChild as PageHeaderElement;

    expect(header.heading).toBe('Supervisory Board');
    expect(header.subheading).toBe('Acme AG');
    expect([...header.children].map((child) => [child.slot, child.textContent])).toEqual([
      ['badges', 'Active'],
      ['actions', 'Edit'],
    ]);

    rerender(<PageHeader heading="Advisory Board" />);
    await act(settle);

    expect(header.heading).toBe('Advisory Board');
    expect(header.subheading).toBe('');
    expect(header.children).toHaveLength(0);
  });
});
