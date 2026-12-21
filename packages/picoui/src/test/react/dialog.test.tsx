import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { DialogElement } from '../../main/index.js';
import { Dialog } from '../../main/react/index.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('Dialog', () => {
  it('sets the element\'s props, and renders the body, the icon, the actions and the footer', async () => {
    const { container } = render(
      <Dialog heading="Settings" width="wide" closedBy="any" icon="!" actions="Help" footer={<b>OK</b>}>
        <p>Text</p>
      </Dialog>,
    );

    await act(settle);

    const dialog = container.firstElementChild as DialogElement;

    expect([dialog.heading, dialog.width, dialog.closedBy]).toEqual(['Settings', 'wide', 'any']);
    expect([...dialog.children].map((child) => [child.slot, child.textContent])).toEqual([
      ['icon', '!'],
      ['actions', 'Help'],
      ['footer', 'OK'],
      ['', 'Text'],
    ]);
  });

  it('sets `open` only when given, and calls `onToggle` and `onCancel`', async () => {
    const onToggle = vi.fn();
    const onCancel = vi.fn();
    const { container, rerender } = render(<Dialog onToggle={onToggle} onCancel={onCancel}>Text</Dialog>);

    await act(settle);

    const dialog = container.firstElementChild as DialogElement;

    act(() => {
      dialog.open = true;
    });
    rerender(<Dialog onToggle={onToggle} onCancel={onCancel}>Text …</Dialog>);
    await act(settle);

    // Not given: what the element has stays.
    expect(dialog.open).toBe(true);

    rerender(<Dialog open={false} onToggle={onToggle} onCancel={onCancel}>Text</Dialog>);
    await act(settle);

    expect(dialog.open).toBe(false);

    act(() => {
      dialog.open = true;
      dialog.dispatchEvent(new Event('toggle'));
      dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    });

    expect(onToggle).toHaveBeenLastCalledWith(true);
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('sets `maximized` only when the prop changes: the user\'s choice stays meanwhile', async () => {
    const { container, rerender } = render(<Dialog maximizable maximized={false}>Text</Dialog>);

    await act(settle);

    const dialog = container.firstElementChild as DialogElement;

    act(() => {
      dialog.maximized = true;
    });
    rerender(<Dialog maximizable maximized={false}>Text …</Dialog>);
    await act(settle);

    expect(dialog.maximized).toBe(true);

    rerender(<Dialog maximizable maximized>Text</Dialog>);
    rerender(<Dialog maximizable maximized={false}>Text</Dialog>);
    await act(settle);

    expect(dialog.maximized).toBe(false);
  });
});
