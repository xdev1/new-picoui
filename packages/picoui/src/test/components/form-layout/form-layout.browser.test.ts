import { afterEach, describe, expect, it } from 'vitest';

import {
  CheckboxElement,
  FormLayoutElement,
  FormSectionElement,
  RadioGroupElement,
  TextFieldElement,
} from '../../../main/index.js';

customElements.define('browser-form-layout', class extends FormLayoutElement {});
customElements.define('browser-layout-text-field', class extends TextFieldElement {});
customElements.define('browser-layout-checkbox', class extends CheckboxElement {});
customElements.define('browser-layout-radio-group', class extends RadioGroupElement {});
customElements.define('browser-form-section', class extends FormSectionElement {});

afterEach(() => {
  document.body.replaceChildren();
});

function frame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

function mount(): { layout: FormLayoutElement; name: Element; note: Element; nested: Element; check: Element } {
  document.body.innerHTML = `
    <browser-form-layout labels="aside" style="width: 600px">
      <browser-layout-text-field id="name" label="Name"></browser-layout-text-field>
      <fieldset><legend>More</legend><browser-layout-text-field id="note" label="Note"></browser-layout-text-field></fieldset>
      <div><browser-layout-text-field id="nested" label="Nested"></browser-layout-text-field></div>
      <browser-layout-checkbox id="check" label="News"></browser-layout-checkbox>
    </browser-form-layout>
  `;

  const get = (id: string) => document.getElementById(id)!;

  return {
    layout: document.querySelector('browser-form-layout')!,
    name: get('name'),
    note: get('note'),
    nested: get('nested'),
    check: get('check'),
  };
}

const left = (element: Element, part: string) =>
  element.shadowRoot!.querySelector(`[part~="${part}"]`)!.getBoundingClientRect().left;

describe('the form layout in the browser', () => {
  it('puts the labels of its fields and of a fieldset\'s fields beside them, in one column', async () => {
    const { name, note, nested, check } = mount();

    await frame();

    expect(name.matches(':state(labels-aside)')).toBe(true);
    expect(note.matches(':state(labels-aside)')).toBe(true);
    expect(nested.matches(':state(labels-aside)')).toBe(false);
    expect(check.matches(':state(aside-control)')).toBe(true);
    expect(left(note, 'input')).toBe(left(name, 'input'));
    expect(left(name, 'input')).toBeGreaterThan(left(name, 'label'));
  });

  it('puts the labels above where it is narrow, and with labels above', async () => {
    const { layout, name } = mount();

    (layout as HTMLElement).style.width = '200px';
    await frame();
    await frame();
    expect(name.matches(':state(labels-aside)')).toBe(false);

    (layout as HTMLElement).style.width = '600px';
    await frame();
    await frame();
    expect(name.matches(':state(labels-aside)')).toBe(true);

    layout.labels = 'above';
    // Reading the shadow root runs the batched render.
    void layout.shadowRoot;
    expect(name.matches(':state(labels-aside)')).toBe(false);
  });

  it('stays as it was while it is not shown', async () => {
    const { layout, name } = mount();

    await frame();
    await frame();
    layout.hidden = true;
    await frame();
    await frame();
    expect(name.matches(':state(labels-aside)')).toBe(true);
  });

  it('aligns the labels to the start with aside-start', async () => {
    const { layout, name } = mount();

    layout.labels = 'aside-start';
    await frame();
    expect(name.matches(':state(labels-start)')).toBe(true);
  });

  it('lines up the fields of a form section, also in a disabled fieldset, which disables them', async () => {
    document.body.innerHTML = `
      <browser-form-layout labels="aside" style="width: 600px">
        <browser-layout-text-field id="name" label="Name"></browser-layout-text-field>
        <browser-form-section heading="Address"><browser-layout-text-field id="city" label="A long label"></browser-layout-text-field></browser-form-section>
        <fieldset disabled><browser-form-section heading="Account"><browser-layout-text-field id="account" label="Account"></browser-layout-text-field></browser-form-section></fieldset>
      </browser-form-layout>
    `;
    await frame();

    const get = (id: string) => document.getElementById(id)!;

    expect(get('city').matches(':state(labels-aside)')).toBe(true);
    expect(get('account').matches(':state(labels-aside)')).toBe(true);
    expect(left(get('name'), 'input')).toBe(left(get('city'), 'input'));
    expect(left(get('account'), 'input')).toBe(left(get('city'), 'input'));
    expect(get('account').matches(':disabled')).toBe(true);
    expect(get('city').matches(':disabled')).toBe(false);
  });

  it('gives a control the rest of a layout with more columns, and a section without a heading no room', async () => {
    document.body.innerHTML = `
      <browser-form-layout labels="aside" style="width: 600px; grid-template-columns: repeat(2, 100px minmax(0, 1fr))">
        <browser-layout-text-field id="name" label="Name"></browser-layout-text-field>
        <browser-form-section id="row"><browser-layout-text-field id="city" label="City"></browser-layout-text-field></browser-form-section>
      </browser-form-layout>
    `;
    await frame();

    const boxOf = (id: string, part: string) =>
      document.getElementById(id)!.shadowRoot!.querySelector(`[part~="${part}"]`)!.getBoundingClientRect();

    expect(boxOf('name', 'frame').right).toBe(
      document.querySelector('browser-form-layout')!.getBoundingClientRect().right,
    );
    expect(boxOf('row', 'header').height).toBe(0);
  });

  it('spans what is no field over both columns, also in a form section', async () => {
    document.body.innerHTML = `
      <browser-form-layout labels="aside" style="width: 600px">
        <p id="text">Text</p>
        <browser-form-section heading="Address">
          <browser-layout-text-field id="city" label="A long label"></browser-layout-text-field>
          <p id="note">Note</p>
          <fieldset><browser-layout-text-field id="street" label="Street"></browser-layout-text-field></fieldset>
          <browser-form-section heading="More"><p id="inner">Inner</p></browser-form-section>
        </browser-form-section>
      </browser-form-layout>
    `;
    await frame();

    const get = (id: string) => document.getElementById(id)!;

    for (const id of ['text', 'note', 'inner']) {
      expect(get(id).getBoundingClientRect().width).toBe(600);
    }

    expect(left(get('street'), 'input')).toBe(left(get('city'), 'input'));
  });

  it('puts the label of a segmented radio group on its text\'s line, the frame as wide as its options', async () => {
    document.body.innerHTML = `
      <browser-form-layout labels="aside" style="width: 600px">
        <browser-layout-radio-group label="Color scheme" appearance="segmented"></browser-layout-radio-group>
      </browser-form-layout>
    `;

    const group = document.querySelector<RadioGroupElement>('browser-layout-radio-group')!;

    group.options = [{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }];
    await frame();

    const boxOf = (selector: string) => group.shadowRoot!.querySelector(selector)!.getBoundingClientRect();
    const middleOf = ({ top, height }: DOMRect) => top + height / 2;

    expect(Math.abs(middleOf(boxOf('#label-text')) - middleOf(boxOf('.option-label')))).toBeLessThan(2);
    expect(boxOf('[part="options"]').right - boxOf('.option:last-child').right).toBeCloseTo(1, 0);
  });
});
