import { afterEach, describe, expect, it } from 'vitest';

import type { MenuState } from '../../../../main/index.js';

// jsdom has no ARIA element references (the browsers do): plain properties stand in, defined before the menu's module
// is loaded (it checks for them once).
for (const name of ['ariaActiveDescendantElement', 'ariaControlsElements']) {
  const values = new WeakMap<Element, unknown>();

  Object.defineProperty(Element.prototype, name, {
    configurable: true,
    get(this: Element) {
      return values.get(this) ?? null;
    },
    set(this: Element, value: unknown) {
      values.set(this, value);
    },
  });
}

const { createMenu } = await import('../../../../main/index.js');

afterEach(() => {
  document.body.replaceChildren();
});

describe('ARIA by element reference', () => {
  it('links a trigger inside a shadow root to the popup in the page, the popup to its item', () => {
    const host = document.createElement('div');
    const trigger = document.createElement('button');
    const popup = document.createElement('div');

    host.attachShadow({ mode: 'open' }).append(trigger);
    document.body.append(host, popup);

    const render = (state: MenuState<string>) => {
      popup.replaceChildren(
        ...state.items.map((label, index) => {
          const item = document.createElement('div');

          item.id = state.itemId(index);
          item.textContent = label;

          return item;
        }),
      );
    };

    const menu = createMenu({
      items: ['Cut', 'Copy'],
      triggerElement: trigger,
      popupContainer: popup,
      render,
      onSelect: () => {},
    });

    expect(trigger.ariaControlsElements).toEqual([popup]);
    expect(trigger.hasAttribute('aria-controls')).toBe(false);

    menu.open('last');
    expect(popup.ariaActiveDescendantElement?.textContent).toBe('Copy');

    menu.destroy();
    expect(popup.ariaActiveDescendantElement).toBeNull();
    expect(trigger.ariaControlsElements).toBeNull();
  });
});
