import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { AlertElement } from '../../main/index.js';
import { Alert } from '../../main/react/index.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('Alert', () => {
  it('sets the element\'s tone, heading and banner, and renders the actions and the message', async () => {
    const { container, rerender } = render(
      <Alert tone="warning" heading="Not approved" banner actions={<b>Approve</b>}>
        <p>The minutes can still be changed.</p>
      </Alert>,
    );

    await act(settle);

    const alert = container.firstElementChild as AlertElement;

    expect([alert.tone, alert.heading, alert.banner]).toEqual(['warning', 'Not approved', true]);
    expect([...alert.children].map((child) => [child.slot, child.textContent])).toEqual([
      ['actions', 'Approve'],
      ['', 'The minutes can still be changed.'],
    ]);

    rerender(
      <Alert>
        <p>The minutes can still be changed.</p>
      </Alert>,
    );
    await act(settle);

    expect([alert.tone, alert.heading, alert.banner]).toEqual(['info', '', false]);
    expect([...alert.children].map((child) => child.slot)).toEqual(['']);
  });

  it('calls `onClose` when the user closes it', async () => {
    const onClose = vi.fn();
    const { container } = render(<Alert closable onClose={onClose}>Sent.</Alert>);

    await act(settle);

    const alert = container.firstElementChild as AlertElement;

    expect(alert.closable).toBe(true);

    act(() => alert.shadowRoot!.querySelector<HTMLElement>('[part="close"]')!.click());

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(alert.hidden).toBe(true);
  });
});
