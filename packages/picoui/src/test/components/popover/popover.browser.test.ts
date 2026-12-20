import { describe, expect, it } from 'vitest';

import {
  ButtonElement,
  FieldOptionElement,
  PopoverElement,
  SelectFieldElement,
  TooltipElement,
} from '../../../main/index.js';

customElements.define('browser-popover', class extends PopoverElement {});
customElements.define('browser-popover-button', class extends ButtonElement {});
customElements.define('browser-popover-select', class extends SelectFieldElement {});
customElements.define('browser-popover-option', class extends FieldOptionElement {});
customElements.define('browser-popover-tooltip', class extends TooltipElement {});

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

function mount(html: string): { popover: PopoverElement; trigger: HTMLElement; surface: HTMLElement } {
  document.body.innerHTML = html;

  const popover = document.querySelector<PopoverElement>('browser-popover')!;

  return {
    popover,
    trigger: popover.firstElementChild as HTMLElement,
    surface: popover.shadowRoot!.querySelector<HTMLElement>('[part="popover"]')!,
  };
}

const isShown = (surface: HTMLElement) => surface.matches(':popover-open');

// A press and its click, as a pointer does them.
function press(target: Element): void {
  const init = { bubbles: true, composed: true, cancelable: true };

  target.dispatchEvent(new PointerEvent('pointerdown', init));
  target.dispatchEvent(new PointerEvent('pointerup', init));
  target.dispatchEvent(new MouseEvent('click', init));
}

const CONTENT = '<div slot="content" style="width: 200px; height: 100px"><button id="inside">Apply</button></div>';

describe('PopoverElement in the browser', () => {
  it('opens and closes by a click on its trigger, and says so', async () => {
    const { popover, trigger, surface } = mount(
      `<browser-popover label="Filters"><button>Filters</button>${CONTENT}</browser-popover>`,
    );
    const states: boolean[] = [];

    popover.addEventListener('toggle', () => states.push(popover.open));

    press(trigger);
    await settle();

    expect([isShown(surface), popover.open, trigger.getAttribute('aria-expanded')]).toEqual([true, true, 'true']);

    press(trigger);
    await settle();

    expect([isShown(surface), popover.open, trigger.getAttribute('aria-expanded')]).toEqual([false, false, 'false']);
    expect(states).toEqual([true, false]);
  });

  it('opens below its trigger, from its start edge', async () => {
    const { popover, trigger, surface } = mount(
      `<div style="padding: 100px"><browser-popover><button>Filters</button>${CONTENT}</browser-popover></div>`,
    );

    popover.open = true;
    await settle();

    const anchor = trigger.getBoundingClientRect();
    const shown = surface.getBoundingClientRect();

    expect(isShown(surface)).toBe(true);
    expect(shown.top - anchor.bottom).toBeCloseTo(4, 0);
    expect(shown.left).toBeCloseTo(anchor.left, 0);
  });

  it('opens from the trigger\'s end edge and above it where there is no room', async () => {
    const { popover, trigger, surface } = mount(
      `<div style="position: fixed; right: 0; bottom: 0">
        <browser-popover><button>Filters</button>${CONTENT}</browser-popover>
      </div>`,
    );

    popover.open = true;
    await settle();

    const anchor = trigger.getBoundingClientRect();
    const shown = surface.getBoundingClientRect();

    expect(anchor.top - shown.bottom).toBeCloseTo(4, 0);
    expect(shown.right).toBeCloseTo(anchor.right, 0);
  });

  it('is closed by the app, and follows when the browser closes it', async () => {
    const { popover, surface } = mount(
      `<browser-popover open><button>Filters</button>${CONTENT}</browser-popover>`,
    );

    await settle();

    expect(isShown(surface)).toBe(true);

    popover.open = false;
    await settle();

    expect(isShown(surface)).toBe(false);

    popover.open = true;
    await settle();
    // As Escape and a press outside do.
    surface.hidePopover();
    await settle();

    // Closed by the browser: `open` follows.
    expect([isShown(surface), popover.open, popover.hasAttribute('open')]).toEqual([false, false, false]);
  });

  it('stays open for a click in its content', async () => {
    const { popover, surface } = mount(
      `<browser-popover><button>Filters</button>${CONTENT}</browser-popover>`,
    );

    popover.open = true;
    await settle();
    press(document.querySelector('#inside')!);
    await settle();

    expect(isShown(surface)).toBe(true);
  });

  it('stays open while a select field in its content shows its list, and after a choice', async () => {
    const { popover, surface } = mount(
      `<browser-popover>
        <button>Filters</button>
        <div slot="content" style="width: 200px">
          <browser-popover-select label="Status">
            <browser-popover-option value="open">Open</browser-popover-option>
            <browser-popover-option value="closed">Closed</browser-popover-option>
          </browser-popover-select>
        </div>
      </browser-popover>`,
    );
    const select = document.querySelector<SelectFieldElement>('browser-popover-select')!;

    popover.open = true;
    await settle();

    select.focus();
    select.shadowRoot!.querySelector('input')!.click();
    await settle();

    const option = select.shadowRoot!.querySelector<HTMLElement>('[role="option"]')!;

    expect(option.getBoundingClientRect().height).toBeGreaterThan(0);
    expect(isShown(surface)).toBe(true);

    press(option);
    await settle();

    expect(select.value).toBe('open');
    expect(isShown(surface)).toBe(true);
  });

  it('takes the button inside a tooltip as its trigger', async () => {
    const { popover, surface } = mount(
      `<div style="padding: 100px">
        <browser-popover>
          <browser-popover-tooltip text="Filters"><browser-popover-button>F</browser-popover-button></browser-popover-tooltip>
          ${CONTENT}
        </browser-popover>
      </div>`,
    );
    const button = document.querySelector<HTMLElement>('browser-popover-button')!;

    expect(button.getAttribute('aria-haspopup')).toBe('dialog');

    press(button);
    await settle();

    const anchor = button.getBoundingClientRect();
    const shown = surface.getBoundingClientRect();

    expect([isShown(surface), popover.open]).toEqual([true, true]);
    expect(shown.top - anchor.bottom).toBeCloseTo(4, 0);
    expect(shown.left).toBeCloseTo(anchor.left, 0);
  });

  it('closes when it leaves the page', async () => {
    const { popover, surface } = mount(`<browser-popover open><button>Filters</button>${CONTENT}</browser-popover>`);

    await settle();
    popover.remove();

    expect(isShown(surface)).toBe(false);
  });
});
