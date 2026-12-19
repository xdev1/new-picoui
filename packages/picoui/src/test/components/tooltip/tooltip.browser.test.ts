import { describe, expect, it } from 'vitest';

import { ButtonElement, TooltipElement } from '../../../main/index.js';

customElements.define('browser-tooltip', class extends TooltipElement {});
customElements.define('browser-tooltip-button', class extends ButtonElement {});

// The tooltip shows after this long (ms), with a margin.
const SHOWN_AFTER = 400;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function mount(html: string): { tooltip: TooltipElement; trigger: HTMLElement; box: HTMLElement } {
  document.body.innerHTML = html;

  const tooltip = document.querySelector<TooltipElement>('browser-tooltip')!;

  return {
    tooltip,
    trigger: tooltip.firstElementChild as HTMLElement,
    box: tooltip.shadowRoot!.querySelector<HTMLElement>('[part="tooltip"]')!,
  };
}

async function hover(trigger: HTMLElement): Promise<void> {
  trigger.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, composed: true, pointerType: 'mouse' }));
  await wait(SHOWN_AFTER);
}

describe('TooltipElement in the browser', () => {
  it('shows its text centered above its trigger, in the top layer', async () => {
    const { tooltip, trigger, box } = mount(
      '<div style="padding: 200px"><browser-tooltip text="Delete the board"><button>Delete</button></browser-tooltip></div>',
    );

    await hover(trigger);

    const popup = tooltip.shadowRoot!.querySelector<HTMLElement>('[popover]')!;
    const anchor = trigger.getBoundingClientRect();
    const shown = box.getBoundingClientRect();

    expect(popup.matches(':popover-open')).toBe(true);
    expect(shown.width).toBeGreaterThan(0);
    expect(anchor.top - shown.bottom).toBeCloseTo(6, 0);
    expect(shown.left + shown.width / 2).toBeCloseTo(anchor.left + anchor.width / 2, 0);
  });

  it('shows below a trigger at the window\'s top, and stays inside the window at its edge', async () => {
    const { trigger, box } = mount(
      '<browser-tooltip text="Delete the board for good"><button>X</button></browser-tooltip>',
    );

    await hover(trigger);

    const anchor = trigger.getBoundingClientRect();
    const shown = box.getBoundingClientRect();

    expect(shown.top - anchor.bottom).toBeCloseTo(6, 0);
    expect(shown.left).toBeGreaterThanOrEqual(0);
  });

  it('adds no box around its trigger, and wraps a long text', async () => {
    const { tooltip, trigger, box } = mount(
      `<div style="display: flex; padding: 200px"><browser-tooltip text="${
        'A long text. '.repeat(12)
      }"><button>X</button></browser-tooltip></div>`,
    );

    expect(getComputedStyle(tooltip).display).toBe('contents');

    await hover(trigger);

    expect(box.getBoundingClientRect().width).toBeLessThanOrEqual(320);
    expect(box.getBoundingClientRect().height).toBeGreaterThan(30);
  });

  it('shows with the keyboard\'s focus on this package\'s button, which it names', async () => {
    const { tooltip, trigger } = mount(
      '<div style="padding: 200px"><browser-tooltip text="Delete"><browser-tooltip-button><svg width="16" height="16"></svg></browser-tooltip-button></browser-tooltip></div>',
    );
    const inner = trigger.shadowRoot!.querySelector('button')!;

    expect(inner.getAttribute('aria-label')).toBe('Delete');

    inner.focus({ focusVisible: true });

    expect(tooltip.shadowRoot!.querySelector('[popover]')!.matches(':popover-open')).toBe(true);

    inner.blur();

    expect(tooltip.shadowRoot!.querySelector('[popover]')!.matches(':popover-open')).toBe(false);
  });

  it('shows a line break of its text as a new line', async () => {
    const { tooltip, trigger, box } = mount(
      '<div style="padding: 200px"><browser-tooltip text="Save"><button>Save</button></browser-tooltip></div>',
    );

    await hover(trigger);

    const oneLine = box.getBoundingClientRect().height;

    tooltip.text = 'Save\nCtrl S';
    await wait(0);

    expect(box.getBoundingClientRect().height).toBeGreaterThan(oneLine * 1.5);
  });
});
