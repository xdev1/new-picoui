import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

import {
  ButtonElement,
  DateFieldElement,
  DialogElement,
  PopoverElement,
  type TooltipElement,
} from '../../../main/index.js';

customElements.define('browser-dialog', class extends DialogElement {});
customElements.define('browser-dialog-button', class extends ButtonElement {});
customElements.define('browser-dialog-date', class extends DateFieldElement {});
customElements.define('browser-dialog-popover', class extends PopoverElement {});

afterEach(() => {
  document.body.replaceChildren();
});

function mount(
  html: string,
): { dialog: DialogElement; surface: HTMLDialogElement; part: (name: string) => HTMLElement } {
  document.body.innerHTML = html;

  const dialog = document.querySelector<DialogElement>('browser-dialog')!;
  const part = (name: string) => dialog.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`)!;

  return { dialog, surface: part('dialog') as HTMLDialogElement, part };
}

// Waits until the modal dialog is open or closed.
async function toggled(dialog: DialogElement, open: boolean): Promise<void> {
  await vi.waitFor(() => expect(dialog.shadowRoot!.querySelector('dialog')!.open).toBe(open), { timeout: 3000 });
}

function escape(target: Element): void {
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true, cancelable: true }),
  );
}

describe('DialogElement in the browser', () => {
  it('opens as a modal dialog by `open`, closes by it, and fires `toggle` each time', async () => {
    const { dialog, surface } = mount('<browser-dialog heading="Settings"><p>Text</p></browser-dialog>');
    const states: boolean[] = [];

    dialog.addEventListener('toggle', () => states.push(dialog.open));
    dialog.open = true;
    await toggled(dialog, true);

    expect(surface.matches(':modal')).toBe(true);
    expect(dialog.getAttribute('open')).toBe('');

    dialog.open = false;
    await toggled(dialog, false);
    await vi.waitFor(() => expect(states).toEqual([true, false]));
  });

  it.each(['dialog', 'drawer'])('leaves room for a focus ring above the content of a %s', async (surface) => {
    const { dialog, part } = mount(
      `<browser-dialog heading="Settings" surface="${surface}" open><p style="margin: 0">Text</p></browser-dialog>`,
    );

    await toggled(dialog, true);
    await Promise.all(
      dialog.shadowRoot!.querySelector('dialog')!.getAnimations().map((animation) => animation.finished),
    );

    const content = dialog.querySelector('p')!.getBoundingClientRect();

    // The body is the scroll area: what lies above its edge is cut.
    expect(content.top - part('body').getBoundingClientRect().top).toBeGreaterThanOrEqual(4);
    // The room is taken back: the content starts where the header ends.
    expect(content.top).toBeCloseTo(part('header').getBoundingClientRect().bottom, 0);
  });

  it('is labelled by its heading, and shows the parts only with content', async () => {
    const { dialog, surface, part } = mount(
      '<browser-dialog heading="Settings" open><p>Text</p></browser-dialog>',
    );

    await toggled(dialog, true);

    const label = dialog.shadowRoot!.getElementById(surface.getAttribute('aria-labelledby')!)!;

    expect(label.textContent).toBe('Settings');
    expect(part('subheading').hidden).toBe(true);
    expect(part('footer').hidden).toBe(true);

    const footer = document.createElement('div');

    footer.slot = 'footer';
    footer.textContent = 'OK';
    dialog.append(footer);
    await vi.waitFor(() => expect(part('footer').hidden).toBe(false));
  });

  it('Escape and the close button fire `cancel`; canceled, it stays open', async () => {
    const { dialog, part } = mount('<browser-dialog heading="Settings" open><p>Text</p></browser-dialog>');
    let keep = true;
    const cancels: string[] = [];

    dialog.addEventListener('cancel', (event) => {
      cancels.push(event.type);
      if (keep) {
        event.preventDefault();
      }
    });
    await toggled(dialog, true);

    escape(part('dialog'));
    part('close').click();
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(cancels).toEqual(['cancel', 'cancel']);
    expect(dialog.open).toBe(true);

    keep = false;
    escape(part('dialog'));
    expect(dialog.open).toBe(false);
    await toggled(dialog, false);
  });

  it.each([
    [
      'a date field\'s calendar',
      '<browser-dialog-date label="Day" selection-mode="dateTime"></browser-dialog-date>',
      () => document.querySelector('browser-dialog-date')!.shadowRoot!.querySelector<HTMLElement>('[part="input"]')!,
    ],
    [
      'a popover',
      '<browser-dialog-popover><button>More</button><p slot="content">Text</p></browser-dialog-popover>',
      () => document.querySelector<HTMLElement>('browser-dialog-popover > button')!,
    ],
  ])('Escape closes %s in it first, then the dialog', async (_name, content, triggerOf) => {
    const { dialog } = mount(`<browser-dialog heading="Meeting" open>${content}</browser-dialog>`);
    const cancel = vi.fn();
    const isOpen = () =>
      document.querySelector('browser-dialog > *')!.shadowRoot!.querySelector('[popover="auto"]')!.matches(
        ':popover-open',
      );

    dialog.addEventListener('cancel', cancel);
    await toggled(dialog, true);
    await userEvent.click(triggerOf());
    await vi.waitFor(() => expect(isOpen()).toBe(true));

    await userEvent.keyboard('{Escape}');
    await vi.waitFor(() => expect(isOpen()).toBe(false));
    expect(cancel).not.toHaveBeenCalled();
    expect(dialog.open).toBe(true);

    await userEvent.keyboard('{Escape}');
    await toggled(dialog, false);
    expect(cancel).toHaveBeenCalledOnce();
  });

  it('closedby: `none` has no close button and ignores Escape; `any` also closes by the backdrop', async () => {
    const { dialog, surface, part } = mount(
      '<browser-dialog heading="Busy" closedby="none" open><p>Text</p></browser-dialog>',
    );

    await toggled(dialog, true);
    expect(part('close').hidden).toBe(true);

    escape(surface);
    expect(dialog.open).toBe(true);

    dialog.closedBy = 'any';
    surface.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, clientX: 1, clientY: 1 }));
    expect(dialog.open).toBe(false);
    expect(() => {
      dialog.closedBy = 'never' as 'none';
    }).toThrow(RangeError);
  });

  it('focuses an element with `autofocus`, else the body\'s first control, and gives the focus back', async () => {
    document.body.innerHTML = '<button id="opener">Open</button>';

    const opener = document.querySelector<HTMLButtonElement>('#opener')!;

    opener.focus();
    document.body.insertAdjacentHTML(
      'beforeend',
      '<browser-dialog heading="Name"><input id="first"><input id="second" autofocus></browser-dialog>',
    );

    const dialog = document.querySelector<DialogElement>('browser-dialog')!;

    dialog.open = true;
    await vi.waitFor(() => expect(document.activeElement?.id).toBe('second'));

    dialog.open = false;
    await toggled(dialog, false);
    await vi.waitFor(() => expect(document.activeElement).toBe(opener));
  });

  it('a submit button in the footer submits the body\'s form', async () => {
    const { dialog } = mount(`
      <browser-dialog heading="Name" open>
        <form><input name="name" value="Ada"></form>
        <browser-dialog-button slot="footer" variant="primary">Save</browser-dialog-button>
      </browser-dialog>
    `);
    const submitted = vi.fn((event: SubmitEvent) => event.preventDefault());

    dialog.querySelector('form')!.addEventListener('submit', submitted);
    await toggled(dialog, true);

    dialog.querySelector<ButtonElement>('browser-dialog-button')!.click();
    await vi.waitFor(() => expect(submitted).toHaveBeenCalledOnce());
  });

  it('maximizable: the button toggles `maximized`, reflected', async () => {
    const { dialog, part } = mount('<browser-dialog heading="Log" maximizable open><p>Text</p></browser-dialog>');

    await toggled(dialog, true);
    expect(part('maximize').getAttribute('aria-label')).toBe('Maximize');

    part('maximize').click();
    expect(dialog.maximized).toBe(true);
    await vi.waitFor(() => expect(dialog.hasAttribute('maximized')).toBe(true));
    await vi.waitFor(() => expect(part('maximize').getAttribute('aria-label')).toBe('Restore'));

    await vi.waitFor(() =>
      expect(part('dialog').getBoundingClientRect().width).toBeGreaterThan(window.innerWidth - 100)
    );
  });

  it('shows the names of the header\'s buttons as this package\'s tooltips', async () => {
    const { dialog, part } = mount('<browser-dialog heading="Log" maximizable open><p>Text</p></browser-dialog>');
    const tooltipOf = (name: string) => part(name).parentElement as TooltipElement;
    const popupOf = (name: string) => tooltipOf(name).shadowRoot!.querySelector<HTMLElement>('[popover]')!;

    await toggled(dialog, true);

    expect([part('close').title, part('maximize').title]).toEqual(['', '']);
    expect([tooltipOf('close').text, tooltipOf('maximize').text]).toEqual(['Close', 'Maximize']);
    expect(part('close').getAttribute('aria-label')).toBe('Close');
    expect(part('close').hasAttribute('aria-description')).toBe(false);

    await userEvent.hover(part('close'));
    await vi.waitFor(() => expect(popupOf('close').matches(':popover-open')).toBe(true));

    part('maximize').click();
    await vi.waitFor(() => expect(tooltipOf('maximize').text).toBe('Restore'));
  });

  it('a drawer reaches from the top of the window to its bottom', async () => {
    const { dialog, part } = mount(
      '<browser-dialog heading="Filters" surface="drawer" open><p>Text</p></browser-dialog>',
    );

    await toggled(dialog, true);
    await vi.waitFor(() => {
      const box = part('dialog').getBoundingClientRect();

      expect(Math.round(box.height)).toBe(window.innerHeight);
      expect(Math.round(box.right)).toBe(window.innerWidth);
    });
  });
});
