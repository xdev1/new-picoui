import { describe, expect, it, vi } from 'vitest';

import type { AppRootElement as AppRootType } from '../../../main/index.js';
import { AppRootElement, StatusViewElement } from '../../../main/index.js';

customElements.define('test-status-view', class extends StatusViewElement {});
customElements.define('test-status-view-provider', class extends AppRootElement {});

function mount(attributes: Readonly<Record<string, string>> = {}, html = ''): StatusViewElement {
  const view = document.createElement('test-status-view') as StatusViewElement;

  for (const [name, value] of Object.entries(attributes)) {
    view.setAttribute(name, value);
  }

  view.innerHTML = html;
  document.body.append(view);

  return view;
}

const part = <E extends HTMLElement = HTMLElement>(view: StatusViewElement, selector: string) =>
  view.shadowRoot!.querySelector<E>(selector)!;

const textOf = (view: StatusViewElement, selector: string) => part(view, selector).textContent;

// Lets a `slotchange` arrive.
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the status view', () => {
  it('shows nothing without a kind and texts', () => {
    const view = mount();

    expect(view.kind).toBe('default');
    expect(view.layout).toBe('inline');
    expect(part(view, '.status-icon').hidden).toBe(true);
    expect(textOf(view, '.heading')).toBe('');
    expect(textOf(view, '.message')).toBe('');
    expect(part(view, '.action').hidden).toBe(true);
    expect(part(view, '.brand').hidden).toBe(true);
    expect(part(view, '.footer').hidden).toBe(true);
  });

  it('a kind gives its icon, heading and message; the app\'s texts replace them', () => {
    const view = mount({ kind: 'no-results' });

    expect(part(view, '.status-icon').hidden).toBe(false);
    expect(part(view, '.status-icon svg')).not.toBeNull();
    expect(textOf(view, '.heading')).toBe('No results');
    expect(textOf(view, '.message')).toBe('Try other search terms or filters.');
    expect(part(view, '.status').dataset['kind']).toBe('no-results');

    view.heading = 'No employees';
    view.message = 'Nobody matches these filters.';
    expect(textOf(view, '.heading')).toBe('No employees');
    expect(textOf(view, '.message')).toBe('Nobody matches these filters.');

    view.kind = 'error';
    view.heading = '';
    expect(textOf(view, '.heading')).toBe('Something went wrong');
    expect(part(view, '.status').dataset['kind']).toBe('error');
  });

  it('its button fires action; none without a label', () => {
    const view = mount({ kind: 'error', 'action-label': 'Try again' });
    const onAction = vi.fn();

    view.addEventListener('action', onAction);
    expect(part(view, '.action').hidden).toBe(false);
    expect(textOf(view, '.action')).toBe('Try again');
    part(view, '.action').shadowRoot!.querySelector('button')!.click();
    expect(onAction).toHaveBeenCalledTimes(1);

    view.actionLabel = '';
    expect(part(view, '.action').hidden).toBe(true);
  });

  it('the layouts: inline, or a card on a screen with the heading as a heading', () => {
    const view = mount({ kind: 'not-found' });

    expect(part(view, '.inline')).not.toBeNull();
    expect(part(view, '.heading').getAttribute('role')).toBeNull();

    view.layout = 'screen';
    expect(view.getAttribute('layout')).toBe('screen');
    expect(part(view, '.screen .card .status')).not.toBeNull();
    expect(part(view, '.heading').getAttribute('role')).toBe('heading');
  });

  it('the brand only with a headline, with the default logo or a slotted one; the footer and an own icon only when slotted', async () => {
    const view = mount(
      { headline: 'Back Office', subheadline: 'Acme' },
      '<svg slot="icon"></svg><svg slot="logo"></svg><a slot="footer" href="#">Sign in</a>',
    );

    await settle();
    expect(part(view, '.brand').hidden).toBe(false);
    expect(textOf(view, '.title')).toBe('Back Office');
    expect(textOf(view, '.subtitle')).toBe('Acme');
    expect(part(view, '.logo slot[name="logo"] > .default-logo')).not.toBeNull();
    expect(part(view, '.footer').hidden).toBe(false);
    expect(part(view, '.status-icon').hidden).toBe(false);

    view.replaceChildren();
    await settle();
    expect(part(view, '.logo').hidden).toBe(false);
    expect(part(view, '.footer').hidden).toBe(true);
    expect(part(view, '.status-icon').hidden).toBe(true);
  });

  it('invalid attributes are the defaults, invalid properties throw', () => {
    const view = mount({ kind: 'nothing', layout: 'popup' });

    expect(view.kind).toBe('default');
    expect(view.layout).toBe('inline');
    expect(() => {
      view.kind = 'nothing' as 'empty';
    }).toThrow(RangeError);
    expect(() => {
      view.layout = 'popup' as 'screen';
    }).toThrow(RangeError);
  });

  it('the kind\'s texts in the provider\'s language, and again when it changes', () => {
    const provider = document.createElement('test-status-view-provider') as AppRootType;
    const listeners = new Set<() => void>();
    let language = 'de';

    provider.i18n = {
      currentLocale: () => language,
      translate: (namespace, key) =>
        namespace === 'ui' && language === 'de' && key === 'statusViewEmpty' ? 'Noch nichts vorhanden' : null,
      onChange: (listener) => {
        listeners.add(listener);

        return () => listeners.delete(listener);
      },
    };

    const view = document.createElement('test-status-view') as StatusViewElement;

    view.kind = 'empty';
    provider.append(view);
    document.body.append(provider);
    expect(textOf(view, '.heading')).toBe('Noch nichts vorhanden');

    language = 'en';
    listeners.forEach((listener) => listener());
    expect(textOf(view, '.heading')).toBe('Nothing here yet');
  });
});
