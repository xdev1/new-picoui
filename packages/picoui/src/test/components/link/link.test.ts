import { afterEach, describe, expect, it, vi } from 'vitest';

import type { LinkNavigateDetail } from '../../../main/index.js';
import { LinkElement } from '../../../main/index.js';

customElements.define('plain-link', class extends LinkElement {});

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

function mount(html: string): LinkElement {
  document.body.innerHTML = html;

  return document.body.firstElementChild as LinkElement;
}

const anchorOf = (link: LinkElement) => link.shadowRoot!.querySelector<HTMLAnchorElement>('a');

// A click the page does not follow: the browser's own way is canceled after everyone saw it.
function click(link: LinkElement, init: MouseEventInit = {}): MouseEvent {
  const event = new MouseEvent('click', { bubbles: true, composed: true, cancelable: true, ...init });

  document.body.addEventListener('click', (each) => each.preventDefault(), { once: true });
  anchorOf(link)!.dispatchEvent(event);

  return event;
}

describe('LinkElement', () => {
  it('with an href is a link of its own, with its target and rel, around its content', () => {
    const link = mount('<plain-link href="/boards/b1">Board 1</plain-link>');
    const anchor = anchorOf(link)!;

    expect(anchor.getAttribute('href')).toBe('/boards/b1');
    expect(anchor.getAttribute('part')).toBe('link');
    expect(anchor.hasAttribute('target')).toBe(false);
    expect(anchor.hasAttribute('rel')).toBe(false);
    expect(anchor.querySelector('slot')!.assignedNodes()[0]!.textContent).toBe('Board 1');

    link.target = '_blank';
    link.rel = 'noreferrer';

    expect([link.getAttribute('target'), link.getAttribute('rel')]).toEqual(['_blank', 'noreferrer']);
    expect([anchorOf(link)!.target, anchorOf(link)!.rel]).toEqual(['_blank', 'noreferrer']);

    link.target = '';

    expect(anchorOf(link)!.hasAttribute('target')).toBe(false);
  });

  it('without an href has no link of its own: only its content, the app\'s link', () => {
    const link = mount('<plain-link><a href="/members">Members</a></plain-link>');

    expect(link.href).toBe('');
    expect(anchorOf(link)).toBeNull();
    expect(link.shadowRoot!.querySelector('slot')!.assignedElements()[0]).toBe(link.querySelector('a'));

    link.href = '/boards';

    expect(link.getAttribute('href')).toBe('/boards');
    expect(anchorOf(link)).not.toBeNull();
  });

  it('fires a cancelable navigate on a plain click, which a router cancels', () => {
    const link = mount('<plain-link href="/boards/b1">Board 1</plain-link>');
    const details: LinkNavigateDetail[] = [];

    link.addEventListener('navigate', (event) => details.push(event.detail));

    // Nobody cancels it: the click stays the browser's.
    const followed = new MouseEvent('click', { bubbles: true, composed: true, cancelable: true });

    link.addEventListener('click', (event) => {
      expect(event.defaultPrevented).toBe(false);
      event.preventDefault();
    }, { once: true });
    anchorOf(link)!.dispatchEvent(followed);

    expect(details).toEqual([{ href: '/boards/b1' }]);

    // A router cancels it: the browser does not follow the link.
    let prevented: boolean | undefined;

    link.addEventListener('navigate', (event) => event.preventDefault());
    link.addEventListener('click', (event) => (prevented = event.defaultPrevented), { once: true });
    click(link);

    expect(details).toHaveLength(2);
    expect(prevented).toBe(true);
  });

  it('fires no navigate for a click the browser does not follow in this tab', () => {
    const link = mount('<plain-link href="/boards/b1">Board 1</plain-link>');
    const onNavigate = vi.fn();

    link.addEventListener('navigate', onNavigate);

    click(link, { ctrlKey: true });
    click(link, { metaKey: true });
    click(link, { shiftKey: true });
    click(link, { button: 1 });

    link.target = '_blank';
    click(link);

    expect(onNavigate).not.toHaveBeenCalled();

    link.target = '_self';
    click(link);

    expect(onNavigate).toHaveBeenCalledTimes(1);
  });

  it('warns once about a link in a link: an href and an <a> in its content', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const link = mount('<plain-link><a href="/members">Members</a></plain-link>');

    expect(link.shadowRoot).not.toBeNull();
    expect(warn).not.toHaveBeenCalled();

    link.href = '/boards';
    expect(link.shadowRoot).not.toBeNull();
    link.target = '_blank';
    expect(link.shadowRoot).not.toBeNull();

    expect(warn).toHaveBeenCalledTimes(1);
  });
});
