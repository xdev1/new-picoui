import { describe, expect, it } from 'vitest';

import { ButtonElement, PopoverElement } from '../../../main/index.js';

customElements.define('test-popover', class extends PopoverElement {});
customElements.define('test-popover-button', class extends ButtonElement {});

function mount(html: string): { popover: PopoverElement; trigger: HTMLElement; surface: HTMLElement } {
  document.body.innerHTML = html;

  const popover = document.querySelector<PopoverElement>('test-popover')!;

  return {
    popover,
    trigger: popover.firstElementChild as HTMLElement,
    surface: popover.shadowRoot!.querySelector<HTMLElement>('[part="popover"]')!,
  };
}

// jsdom has no Popover API: the opening and closing are tested in the browser.
describe('PopoverElement', () => {
  it('has a surface that is a named dialog, with the slot of its content', () => {
    const { popover, surface } = mount(
      '<test-popover label="Filters"><button>Filters</button><div slot="content">…</div></test-popover>',
    );

    expect([surface.getAttribute('role'), surface.getAttribute('popover')]).toEqual(['dialog', 'auto']);
    expect(surface.getAttribute('aria-label')).toBe('Filters');
    expect(surface.querySelector('slot')!.name).toBe('content');

    popover.label = '';

    expect(popover.shadowRoot!.querySelector('[part="popover"]')!.hasAttribute('aria-label')).toBe(false);
  });

  it('reflects `open`', () => {
    const { popover } = mount('<test-popover open><button>Filters</button></test-popover>');

    expect(popover.open).toBe(true);

    popover.open = false;

    expect(popover.hasAttribute('open')).toBe(false);
  });

  it('tells its trigger that it opens a dialog, and takes it back', () => {
    const { popover, trigger } = mount(
      '<test-popover><div slot="content">…</div><button>Filters</button></test-popover>',
    );
    const button = popover.querySelector('button')!;

    expect(trigger.hasAttribute('aria-haspopup')).toBe(false);
    expect([button.getAttribute('aria-haspopup'), button.getAttribute('aria-expanded')]).toEqual(['dialog', 'false']);

    popover.remove();

    expect([button.hasAttribute('aria-haspopup'), button.hasAttribute('aria-expanded')]).toEqual([false, false]);
  });

  it('leaves the trigger\'s own attributes alone', () => {
    const { popover, trigger } = mount(
      '<test-popover><button aria-haspopup="true">Filters</button></test-popover>',
    );

    expect([trigger.getAttribute('aria-haspopup'), trigger.getAttribute('aria-expanded')]).toEqual(['true', 'false']);

    popover.remove();

    expect([trigger.getAttribute('aria-haspopup'), trigger.hasAttribute('aria-expanded')]).toEqual(['true', false]);
  });

  it('marks this package\'s button, which hands it on to its inner button', () => {
    const { trigger } = mount(
      '<test-popover><test-popover-button>Filters</test-popover-button></test-popover>',
    );
    const inner = trigger.shadowRoot!.querySelector('button')!;

    expect([inner.getAttribute('aria-haspopup'), inner.getAttribute('aria-expanded')]).toEqual(['dialog', 'false']);
  });
});
