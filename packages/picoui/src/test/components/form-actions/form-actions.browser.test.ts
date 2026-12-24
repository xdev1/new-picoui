import { afterEach, describe, expect, it } from 'vitest';

import { FormActionsElement, FormLayoutElement, FormSectionElement, TextFieldElement } from '../../../main/index.js';

customElements.define('actions-form-layout', class extends FormLayoutElement {});
customElements.define('actions-form-section', class extends FormSectionElement {});
customElements.define('actions-text-field', class extends TextFieldElement {});
customElements.define('actions-form-actions', class extends FormActionsElement {});

afterEach(() => {
  document.body.replaceChildren();
});

const buttons = '<actions-form-actions><button>Save</button><button>Cancel</button></actions-form-actions>';

async function frames(): Promise<void> {
  for (let i = 0; i < 2; i++) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
}

async function mount(content: string, labels = 'aside', width = 600): Promise<FormLayoutElement> {
  document.body.innerHTML = `
    <actions-form-layout labels="${labels}" style="width: ${width}px">
      <actions-text-field label="A long label"></actions-text-field>
      ${content}
    </actions-form-layout>
  `;
  await frames();

  return document.querySelector<FormLayoutElement>('actions-form-layout')!;
}

const left = (element: Element) => element.getBoundingClientRect().left;
const button = () => document.querySelector('actions-form-actions button')!;

const inputLeft = () =>
  left(document.querySelector('actions-text-field')!.shadowRoot!.querySelector('[part~="input"]')!);
// The input is in the field's frame, whose line is a pixel wide.
const startsWithTheInput = () => Math.abs(left(button()) - inputLeft()) <= 1;

describe('FormActionsElement', () => {
  it('has its buttons side by side, also outside a form layout', () => {
    document.body.innerHTML = buttons;

    const [save, cancel] = document.querySelectorAll('button');

    expect(save!.getBoundingClientRect().top).toBe(cancel!.getBoundingClientRect().top);
    expect(left(cancel!) - save!.getBoundingClientRect().right).toBeCloseTo(8, 0);
  });

  it.each([
    ['the layout', buttons],
    ['a form section', `<actions-form-section heading="Account">${buttons}</actions-form-section>`],
    ['a fieldset', `<fieldset>${buttons}</fieldset>`],
  ])('is in the fields\' column with the labels aside, in %s', async (_place, content) => {
    const layout = await mount(content);

    expect(startsWithTheInput()).toBe(true);
    expect(left(button())).toBeGreaterThan(left(layout) + 50);
  });

  it('is there too when it is added later', async () => {
    const layout = await mount('<actions-form-section heading="Account"></actions-form-section>');

    layout.querySelector('actions-form-section')!.innerHTML = buttons;
    await frames();

    expect(startsWithTheInput()).toBe(true);
  });

  it('is at the start with the labels above, and in a narrow layout', async () => {
    const above = await mount(buttons, 'above');

    expect(left(button())).toBe(left(above));

    const narrow = await mount(buttons, 'aside', 200);

    expect(left(button())).toBe(left(narrow));
  });
});
