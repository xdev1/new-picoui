import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { AppFrameElement } from '../../main/index.js';
import type { AppFrameModule } from '../../main/react/index.js';
import { AppFrame } from '../../main/react/index.js';

const modules: readonly AppFrameModule[] = [
  { id: 'overview', label: 'Overview', href: '/' },
  { id: 'boards', label: 'Boards', href: '/boards' },
];

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('AppFrame', () => {
  it('sets the element\'s properties, and renders the icon, the end and the content', async () => {
    const { container } = render(
      <AppFrame heading="Board Manager" modules={modules} active="boards" icon={<svg />} endContent={<b>End</b>}>
        <main>Content</main>
      </AppFrame>,
    );

    await act(settle);

    const frame = container.firstElementChild as AppFrameElement;

    expect(frame.heading).toBe('Board Manager');
    expect(frame.modules).toBe(modules);
    expect(frame.active).toBe('boards');
    expect(frame.homeHref).toBe('/');
    expect(frame.back).toBeNull();
    expect([...frame.children].map((child) => child.slot)).toEqual(['icon', 'end', '']);
    expect(frame.shadowRoot!.querySelector('.tab[aria-current="page"]')!.textContent).toBe('Boards');
  });

  it('a crumb\'s text is the element\'s, React content is in the crumb\'s slot', async () => {
    const { container, rerender } = render(
      <AppFrame crumbs={[{ label: 'Boards', href: '/boards' }, { label: <em>Supervisory Board</em> }]} />,
    );

    await act(settle);

    const frame = container.firstElementChild as AppFrameElement;
    const crumbs = frame.crumbs;

    expect(crumbs).toEqual([{ label: 'Boards', href: '/boards' }, { label: '' }]);
    expect(frame.querySelector('[slot="crumb-1"]')!.textContent).toBe('Supervisory Board');
    expect(frame.querySelector('[slot="crumb-0"]')).toBeNull();

    // The same crumbs again: no change of the element.
    rerender(<AppFrame crumbs={[{ label: 'Boards', href: '/boards' }, { label: <em>Supervisory Board</em> }]} />);
    await act(settle);
    expect(frame.crumbs).toBe(crumbs);
  });

  it('onNavigate, onBack and onForward are the app\'s router: the element\'s events are canceled', async () => {
    const onNavigate = vi.fn();
    const onBack = vi.fn();
    const { container } = render(<AppFrame modules={modules} back={{}} onNavigate={onNavigate} onBack={onBack} />);

    await act(settle);

    const frame = container.firstElementChild as AppFrameElement;
    const canceled: boolean[] = [];

    for (const name of ['navigate', 'back']) {
      document.addEventListener(name, (event) => canceled.push(event.defaultPrevented), { once: true });
    }

    frame.shadowRoot!.querySelectorAll<HTMLElement>('.tab')[1]!.click();
    frame.shadowRoot!.querySelector<HTMLElement>('.step')!.click();

    expect(onNavigate).toHaveBeenCalledWith('/boards');
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(canceled).toEqual([true, true]);
  });

  it('closable: `onClose` on the close button', async () => {
    const onClose = vi.fn();
    const { container } = render(<AppFrame closable onClose={onClose} />);

    await act(settle);

    (container.firstElementChild as AppFrameElement).shadowRoot!.querySelector<HTMLElement>('.close')!.click();

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('nav="tree": `collapsed` is controlled when given, `onToggle` gets the user\'s choice', async () => {
    const onToggle = vi.fn();
    const { container, rerender } = render(<AppFrame nav="tree" modules={modules} collapsed onToggle={onToggle} />);

    await act(settle);

    const frame = container.firstElementChild as AppFrameElement;

    expect([frame.nav, frame.collapsed]).toEqual(['tree', true]);

    frame.shadowRoot!.querySelector<HTMLElement>('.collapse')!.click();
    expect(onToggle).toHaveBeenCalledWith(false);

    rerender(<AppFrame nav="tree" modules={modules} collapsed onToggle={onToggle} />);
    await act(settle);
    expect(frame.collapsed).toBe(true);
  });
});
