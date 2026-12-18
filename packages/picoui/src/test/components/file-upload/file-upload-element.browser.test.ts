import { afterEach, describe, expect, it, vi } from 'vitest';

import type { I18nAdapter, UploadParams } from '../../../main/index.js';
import { AppRootElement, FileUploadElement } from '../../../main/index.js';

// Form association runs in a real browser (jsdom lacks it).

type Pending = UploadParams & {
  resolve: (result?: string) => void;
  reject: (error: unknown) => void;
};

const TAG = 'form-upload';

customElements.define(TAG, class extends FileUploadElement {});

afterEach(() => {
  document.body.replaceChildren();
});

const file = (name: string, type = 'text/plain') => new File(['x'], name, { type });

// Lets pending promises settle.
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

// A form with one element, whose uploads the test ends itself.
function mount(
  options: Partial<Pick<FileUploadElement, 'name' | 'required' | 'multiple' | 'accept' | 'disabled'>> = {},
) {
  const pending: Pending[] = [];
  const form = document.createElement('form');
  const fieldset = document.createElement('fieldset');
  const element = document.createElement(TAG) as FileUploadElement;

  Object.assign(element, {
    multiple: true,
    ...options,
    upload: (params: UploadParams) =>
      new Promise<string | void>((resolve, reject) => pending.push({ ...params, resolve, reject })),
  });
  fieldset.append(element);
  form.append(fieldset);
  document.body.append(form);

  const shadow = element.shadowRoot!;

  const choose = (...files: File[]) => {
    const input = shadow.querySelector<HTMLInputElement>('input[type="file"]')!;
    const transfer = new DataTransfer();

    for (const added of files) {
      transfer.items.add(added);
    }

    input.files = transfer.files;
    input.dispatchEvent(new Event('change'));
  };

  const remove = (name: string) => {
    const row = [...shadow.querySelectorAll('li')].find((li) => li.textContent?.includes(name));

    row?.querySelector<HTMLElement>('[data-action="remove"]')?.click();
  };

  const values = () => new FormData(form).getAll(element.name);

  return { form, fieldset, element, pending, shadow, choose, remove, values };
}

describe('form association', () => {
  describe('value', () => {
    it('submits the result of every done file under the name', async () => {
      const { choose, pending, values } = mount({ name: 'attachments' });

      choose(file('a.txt'), file('b.txt'), file('c.txt'));
      pending[0]!.resolve('id-a');
      pending[1]!.resolve('id-b');
      await flush();

      expect(values()).toEqual(['id-a', 'id-b']);
    });

    it('drops the result of a removed file', async () => {
      const { choose, pending, remove, values } = mount({ name: 'attachments' });

      choose(file('a.txt'), file('b.txt'));
      pending[0]!.resolve('id-a');
      pending[1]!.resolve('id-b');
      await flush();
      remove('a.txt');

      expect(values()).toEqual(['id-b']);
    });

    it('submits nothing for a file without a result, and nothing without a name', async () => {
      const { form, element, choose, pending, values } = mount({ name: 'attachments' });

      choose(file('a.txt'), file('b.txt'));
      pending[0]!.resolve();
      pending[1]!.resolve('id-b');
      await flush();

      expect(values()).toEqual(['id-b']);

      element.name = '';

      expect([...new FormData(form).keys()]).toEqual([]);
    });
  });

  describe('validity', () => {
    it('is invalid while files are unfinished', async () => {
      const { element, choose, pending } = mount();

      choose(file('a.txt'));

      expect(element.checkValidity()).toBe(false);
      expect(element.validity.badInput).toBe(true);
      expect(element.validationMessage).toBe('Wait until all uploads are finished.');

      pending[0]!.resolve('id');
      await flush();

      expect(element.checkValidity()).toBe(true);
    });

    it('is invalid with failed or aborted files, and that message wins', async () => {
      const { element, choose, pending } = mount();

      choose(file('a.txt'), file('b.txt'));
      pending[0]!.reject(new Error('boom'));
      await flush();

      expect(element.validity.badInput).toBe(true);
      expect(element.validationMessage).toBe('Retry or remove the files that failed.');
    });

    it('needs a done file with required', async () => {
      const { element, choose, pending } = mount({ required: true });

      expect(element.validity.valueMissing).toBe(true);
      expect(element.validationMessage).toBe('Please add a file.');

      choose(file('a.txt'));
      pending[0]!.resolve();
      await flush();

      expect(element.validity.valid).toBe(true);
    });

    it('ignores rejected files', () => {
      const { element, choose } = mount({ accept: '.pdf' });

      choose(file('a.txt'));

      expect(element.items[0]!.status).toBe('rejected');
      expect(element.validity.valid).toBe(true);
    });

    it('prefers the message of setCustomValidity', () => {
      const { element } = mount({ required: true });

      element.setCustomValidity('Choose your invoice');

      expect(element.validity.customError).toBe(true);
      expect(element.validity.valueMissing).toBe(true);
      expect(element.validationMessage).toBe('Choose your invoice');

      element.setCustomValidity('');

      expect(element.validationMessage).toBe('Please add a file.');
    });

    it('shows its own message on an invalid submit, instead of the browser bubble, until it is valid again', async () => {
      const { form, element, choose, pending } = mount({ required: true });
      // Reading `shadowRoot` runs the pending render.
      const errorOf = () => element.shadowRoot!.querySelector<HTMLElement>('[part="error"]')!;

      expect(errorOf().hidden).toBe(true);

      form.requestSubmit();

      expect(errorOf().hidden).toBe(false);
      expect(errorOf().textContent).toBe('Please add a file.');

      choose(file('a.txt'));

      expect(errorOf().textContent).toBe('Wait until all uploads are finished.');

      pending[0]!.resolve('id');
      await flush();

      expect(errorOf().hidden).toBe(true);
      expect(element.shadowRoot!.querySelector('.root')!.hasAttribute('data-invalid')).toBe(false);
    });

    it('is invalid with the error attribute, its first error, until it is empty again', () => {
      const { element, form } = mount();
      const submit = vi.fn((event: Event) => event.preventDefault());

      form.addEventListener('submit', submit);
      element.setCustomValidity('Own message');
      element.error = 'Add at least one file';

      expect(element.validity.customError).toBe(true);
      expect(element.validationMessage).toBe('Add at least one file');

      form.requestSubmit();
      expect(submit).not.toHaveBeenCalled();

      element.error = '';
      element.setCustomValidity('');

      expect(element.validity.valid).toBe(true);
    });

    it('is invalid with a text in the error slot', () => {
      const { element } = mount();
      const text = document.createElement('span');

      text.slot = 'error';
      text.textContent = 'From the slot';
      element.append(text);

      expect(element.validationMessage).toBe('From the slot');
    });

    it('blocks the submit of its form', () => {
      const { form } = mount({ required: true });
      const submit = vi.fn((event: Event) => event.preventDefault());

      form.addEventListener('submit', submit);
      form.requestSubmit();

      expect(submit).not.toHaveBeenCalled();
    });

    it('has the form members of an input', () => {
      const { form, element } = mount();

      expect(element.form).toBe(form);
      expect(element.willValidate).toBe(true);
      expect(element.reportValidity()).toBe(true);
    });
  });

  it('empties the list and aborts the uploads on a form reset', () => {
    const { form, element, choose, pending } = mount({ name: 'attachments' });
    const change = vi.fn();

    choose(file('a.txt'));
    element.addEventListener('change', change);
    form.reset();

    expect(element.items).toEqual([]);
    expect(pending[0]!.signal.aborted).toBe(true);
    expect(change).toHaveBeenCalledTimes(1);
  });

  describe('disabled', () => {
    it('is disabled by a disabled fieldset, like an input', async () => {
      const { fieldset, element, choose, pending, values } = mount({ name: 'attachments' });

      choose(file('a.txt'));
      pending[0]!.resolve('id-a');
      await flush();
      fieldset.disabled = true;

      expect(element.shadowRoot!.querySelector('[part="root"]')!.hasAttribute('inert')).toBe(true);
      expect(element.disabled).toBe(false);
      expect(element.willValidate).toBe(false);
      expect(values()).toEqual([]);

      choose(file('b.txt'));

      expect(element.items).toHaveLength(1);

      fieldset.disabled = false;

      expect(element.shadowRoot!.querySelector('[part="root"]')!.hasAttribute('inert')).toBe(false);
      expect(values()).toEqual(['id-a']);
    });

    it('is neither submitted nor validated with its own disabled', () => {
      const { element } = mount({ required: true, disabled: true });

      expect(element.willValidate).toBe(false);
      expect(element.checkValidity()).toBe(true);
    });
  });
});

// The layout needs a real browser too.
describe('density', () => {
  // The drop line's padding, per density (`styles.ts`), in the frame's text size (the theme's `fontSize`, 14px).
  it.each(
    [
      ['compact', 0.571],
      ['normal', 0.857],
      ['comfortable', 1.429],
    ] as const,
  )('gives the empty element (%s) the height of its drop line, also as its least height', async (density, padding) => {
    const element = document.createElement(TAG) as FileUploadElement;

    element.density = density;
    document.body.append(element);
    await flush();

    // A button (2.15em and its border), the padding and the frame's border.
    const height = 14 * (2.15 + 2 * padding) + 4;

    expect(element.getBoundingClientRect().height).toBeCloseTo(height, 0);
    expect(Number.parseFloat(getComputedStyle(element).minHeight)).toBeCloseTo(height, 0);
  });
});

describe('provider', () => {
  // In the browser: jsdom still finds the provider an element was taken out of.
  customElements.define('test-move-root', class extends AppRootElement {});
  customElements.define('test-move-upload', class extends FileUploadElement {});

  function germanWhen(isGerman: () => boolean) {
    const listeners = new Set<() => void>();

    const i18n: I18nAdapter = {
      currentLocale: () => (isGerman() ? 'de' : 'en'),
      translate: (namespace, key) =>
        namespace === 'ui' && key === 'fileUploadBrowse' && isGerman() ? 'Durchsuchen' : null,
      onChange: (listener) => {
        listeners.add(listener);

        return () => listeners.delete(listener);
      },
    };

    return { i18n, listeners };
  }

  const browse = (upload: FileUploadElement) => upload.shadowRoot!.querySelector('.browse')!.textContent;

  it('follows the language while connected, also after a move, and takes the page\'s provider when out of it', () => {
    let isGerman = false;
    const { i18n, listeners } = germanWhen(() => isGerman);
    const root = document.createElement('test-move-root') as AppRootElement;
    const upload = document.createElement('test-move-upload') as FileUploadElement;

    root.i18n = i18n;
    root.append(upload);
    document.body.append(root);

    const box = document.createElement('div');

    root.append(box);
    box.append(upload);
    isGerman = true;
    listeners.forEach((listener) => listener());
    expect(browse(upload)).toBe('Durchsuchen');

    root.remove();
    document.body.append(upload);
    expect(browse(upload)).toBe('Browse');
  });
});

// The focus on the package's buttons needs `delegatesFocus`, which jsdom lacks.
describe('focus', () => {
  // The name of the focused button: its `aria-label` or its text.
  const focusedName = (shadow: ShadowRoot) => {
    const focused = shadow.activeElement;

    return focused?.getAttribute('aria-label') ?? focused?.textContent?.trim();
  };

  const button = (container: ParentNode, name: string) =>
    [...container.querySelectorAll<HTMLElement>('[data-action], .browse, .clear')].find((each) =>
      (each.getAttribute('aria-label') ?? each.textContent?.trim()) === name
    )!;

  it('goes to "Browse" on a click on its own label, and on one of a <label for>', async () => {
    const { element, shadow } = mount();
    const label = document.createElement('label');

    element.label = 'Attachments';
    await flush();
    shadow.querySelector<HTMLElement>('[part="label"]')!.click();
    expect(focusedName(shadow)).toBe('Browse');

    button(shadow, 'Browse').blur();
    element.id = 'files';
    label.htmlFor = 'files';
    label.textContent = 'Attachments';
    document.body.prepend(label);
    label.click();
    expect(focusedName(shadow)).toBe('Browse');
  });

  it('goes to "Browse" after "Clear"', async () => {
    const { choose, shadow } = mount();

    choose(file('a.txt'));
    await flush();
    button(shadow, 'Clear').focus();
    button(shadow, 'Clear').click();

    expect(focusedName(shadow)).toBe('Browse');
  });

  it('stays in the row when its buttons change, and goes to "Browse" when the last row goes', async () => {
    const { choose, shadow } = mount();

    choose(file('a.txt'));
    await flush();
    button(shadow, 'Stop').focus();
    button(shadow, 'Stop').click();
    expect(focusedName(shadow)).toBe('Retry');

    await flush();
    button(shadow, 'Remove').focus();
    button(shadow, 'Remove').click();
    expect(focusedName(shadow)).toBe('Browse');
  });

  it('shows a button\'s label as its tooltip on keyboard focus, and hides it on blur and Escape', async () => {
    const { choose, shadow } = mount();
    const tooltip = shadow.querySelector<HTMLElement>('[role="tooltip"]')!;

    choose(file('a.txt'));
    await flush();

    const stop = button(shadow, 'Stop');

    // No pointer was used: a focus by script counts as the keyboard's.
    stop.focus();
    expect(tooltip.matches(':popover-open')).toBe(true);
    expect(tooltip.textContent).toBe('Stop');
    expect(stop.hasAttribute('data-tooltip-anchor')).toBe(true);

    stop.blur();
    expect(tooltip.matches(':popover-open')).toBe(false);
    expect(stop.hasAttribute('data-tooltip-anchor')).toBe(false);

    stop.focus();
    stop.shadowRoot!.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true }),
    );
    expect(tooltip.matches(':popover-open')).toBe(false);
  });
});
