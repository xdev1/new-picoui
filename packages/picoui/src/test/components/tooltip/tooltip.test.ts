import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TooltipElement } from '../../../main/index.js';

customElements.define('plain-tooltip', class extends TooltipElement {});

function mount(html: string): { tooltip: TooltipElement; trigger: HTMLElement } {
  document.body.innerHTML = html;

  const tooltip = document.body.firstElementChild as TooltipElement;

  return { tooltip, trigger: tooltip.firstElementChild as HTMLElement };
}

const popupOf = (tooltip: TooltipElement) => tooltip.shadowRoot!.querySelector<HTMLElement>('[popover]')!;

// Shown: jsdom's stand-in of the popover API marks it.
const isShown = (tooltip: TooltipElement) => popupOf(tooltip).hasAttribute('data-popover-open');

const pointer = (target: Element, type: string, init: PointerEventInit = {}) =>
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, ...init }));

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('TooltipElement', () => {
  it('shows its text once the pointer rested on its trigger, and hides it when the pointer leaves', () => {
    const { tooltip, trigger } = mount(
      '<plain-tooltip text="Delete the board"><button>Delete</button></plain-tooltip>',
    );

    pointer(trigger, 'pointerover');
    vi.advanceTimersByTime(299);

    expect(isShown(tooltip)).toBe(false);

    vi.advanceTimersByTime(1);

    expect(isShown(tooltip)).toBe(true);
    expect(tooltip.shadowRoot!.querySelector('[part="tooltip"]')!.textContent).toBe('Delete the board');

    pointer(trigger, 'pointerout', { relatedTarget: document.body });

    expect(isShown(tooltip)).toBe(false);
  });

  it('does not show when the pointer left before the delay, and stays while the pointer moves onto the tooltip', () => {
    const { tooltip, trigger } = mount('<plain-tooltip text="Delete"><button>X</button></plain-tooltip>');

    pointer(trigger, 'pointerover');
    pointer(trigger, 'pointerout', { relatedTarget: document.body });
    vi.advanceTimersByTime(300);

    expect(isShown(tooltip)).toBe(false);

    pointer(trigger, 'pointerover');
    vi.advanceTimersByTime(300);
    // From the trigger onto the tooltip: for a listener of the host, the pointer's new place is the host.
    pointer(trigger, 'pointerout', { relatedTarget: tooltip });

    expect(isShown(tooltip)).toBe(true);
  });

  it('has no tooltip while its trigger shows a popup of its own, and hides when a click opens one', () => {
    const { tooltip, trigger } = mount(
      '<plain-tooltip text="More"><button aria-expanded="true">X</button></plain-tooltip>',
    );

    pointer(trigger, 'pointerover');
    vi.advanceTimersByTime(300);

    expect(isShown(tooltip)).toBe(false);

    trigger.setAttribute('aria-expanded', 'false');
    pointer(trigger, 'pointerover');
    vi.advanceTimersByTime(300);

    expect(isShown(tooltip)).toBe(true);

    trigger.setAttribute('aria-expanded', 'true');
    trigger.click();

    expect(isShown(tooltip)).toBe(false);
  });

  it('has no tooltip for a touch, and none without a text', () => {
    const { tooltip, trigger } = mount('<plain-tooltip text="Delete"><button>X</button></plain-tooltip>');

    pointer(trigger, 'pointerover', { pointerType: 'touch' });
    vi.advanceTimersByTime(300);

    expect(isShown(tooltip)).toBe(false);

    tooltip.text = '';
    pointer(trigger, 'pointerover');
    vi.advanceTimersByTime(300);

    expect(isShown(tooltip)).toBe(false);
  });

  it('shows at once with the keyboard\'s focus, and hides on Escape, a press and when the focus leaves', () => {
    const { tooltip, trigger } = mount('<plain-tooltip text="Delete"><button>X</button></plain-tooltip>');
    const matches = vi.spyOn(trigger, 'matches').mockImplementation((selector) => selector === ':focus-visible');

    trigger.dispatchEvent(new FocusEvent('focusin', { bubbles: true, composed: true }));

    expect(isShown(tooltip)).toBe(true);

    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true }));

    expect(isShown(tooltip)).toBe(false);

    trigger.dispatchEvent(new FocusEvent('focusin', { bubbles: true, composed: true }));
    pointer(trigger, 'pointerdown');

    expect(isShown(tooltip)).toBe(false);

    trigger.dispatchEvent(new FocusEvent('focusin', { bubbles: true, composed: true }));
    trigger.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));

    expect(isShown(tooltip)).toBe(false);

    // A click's focus shows nothing.
    matches.mockReturnValue(false);
    trigger.dispatchEvent(new FocusEvent('focusin', { bubbles: true, composed: true }));

    expect(isShown(tooltip)).toBe(false);
  });

  it('hides when its text is emptied and when it is disconnected', () => {
    const { tooltip, trigger } = mount('<plain-tooltip text="Delete"><button>X</button></plain-tooltip>');

    pointer(trigger, 'pointerover');
    vi.advanceTimersByTime(300);
    tooltip.text = '';

    expect(tooltip.shadowRoot).not.toBeNull();
    expect(isShown(tooltip)).toBe(false);

    tooltip.text = 'Delete';
    pointer(trigger, 'pointerover');
    vi.advanceTimersByTime(300);

    expect(isShown(tooltip)).toBe(true);

    tooltip.remove();

    expect(isShown(tooltip)).toBe(false);
  });

  it('names a trigger without a name, and takes the name back', () => {
    const { tooltip, trigger } = mount('<plain-tooltip text="Delete"><button><svg></svg></button></plain-tooltip>');

    expect(tooltip.shadowRoot).not.toBeNull();
    expect(trigger.getAttribute('aria-label')).toBe('Delete');
    expect(trigger.hasAttribute('aria-description')).toBe(false);

    tooltip.text = 'Remove';

    expect(tooltip.shadowRoot).not.toBeNull();
    expect(trigger.getAttribute('aria-label')).toBe('Remove');

    tooltip.remove();

    expect(trigger.hasAttribute('aria-label')).toBe(false);
  });

  it('describes a trigger with a name, never over the app\'s own description or with the name again', () => {
    const { trigger } = mount(
      '<plain-tooltip text="Delete the board for good"><button>Delete</button></plain-tooltip>',
    );

    expect(trigger.getAttribute('aria-description')).toBe('Delete the board for good');
    expect(trigger.hasAttribute('aria-label')).toBe(false);

    const own = mount(
      '<plain-tooltip text="Delete"><button aria-label="Remove" aria-description="Own">X</button></plain-tooltip>',
    );

    expect(own.tooltip.shadowRoot).not.toBeNull();
    expect(own.trigger.getAttribute('aria-description')).toBe('Own');

    const same = mount('<plain-tooltip text="Delete"><button aria-label="Delete"></button></plain-tooltip>');

    expect(same.tooltip.shadowRoot).not.toBeNull();
    expect(same.trigger.hasAttribute('aria-description')).toBe(false);
  });

  it('reflects its text, and hides its popup from assistive tech', () => {
    const { tooltip } = mount('<plain-tooltip><button>X</button></plain-tooltip>');

    tooltip.text = 'Delete';

    expect(tooltip.getAttribute('text')).toBe('Delete');
    expect(popupOf(tooltip).getAttribute('aria-hidden')).toBe('true');
  });

  it('gives its trigger a text with line breaks in one line', () => {
    const { tooltip, trigger } = mount(
      '<plain-tooltip text="Saves the board&#10;Ctrl S"><button>Save</button></plain-tooltip>',
    );

    expect(trigger.getAttribute('aria-description')).toBe('Saves the board Ctrl S');
    expect(tooltip.shadowRoot!.querySelector('[part="tooltip"]')!.textContent).toBe('Saves the board\nCtrl S');
  });
});
