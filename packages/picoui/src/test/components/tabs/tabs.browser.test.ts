import { afterEach, describe, expect, it } from 'vitest';

import { TabElement, TabPanelElement, TabsElement, TextFieldElement } from '../../../main/index.js';

customElements.define('form-tabs', class extends TabsElement {});
customElements.define('form-tab', class extends TabElement {});
customElements.define('form-tab-panel', class extends TabPanelElement {});
customElements.define('form-text-field', class extends TextFieldElement {});

afterEach(() => {
  document.body.replaceChildren();
});

// A form over two tabs, each with a required field; `first` and `second` are the fields' start values.
function mount(first: string, second: string): { form: HTMLFormElement; tabs: TabsElement } {
  document.body.innerHTML = `
    <form>
      <form-tabs>
        <form-tab value="general">General</form-tab>
        <form-tab value="region">Region</form-tab>
        <form-tab-panel value="general">
          <form-text-field name="name" label="Name" required value="${first}"></form-text-field>
        </form-tab-panel>
        <form-tab-panel value="region">
          <form-text-field name="zone" label="Time zone" required value="${second}"></form-text-field>
        </form-tab-panel>
      </form-tabs>
    </form>
  `;

  const form = document.querySelector('form')!;

  form.addEventListener('submit', (event) => event.preventDefault());

  return { form, tabs: document.querySelector<TabsElement>('form-tabs')! };
}

const fieldOf = (name: string) => document.querySelector<TextFieldElement>(`form-text-field[name="${name}"]`)!;

describe('tabs in a form (browser)', () => {
  it('a submit shows the tab of the first invalid field, which takes the focus', () => {
    const { form, tabs } = mount('Acme', '');
    let changes = 0;

    tabs.addEventListener('change', () => changes++);
    form.requestSubmit();

    expect(tabs.value).toBe('region');
    expect(document.activeElement).toBe(fieldOf('zone'));
    expect(fieldOf('zone').checkVisibility()).toBe(true);
    expect(changes).toBe(1);
  });

  it('stays on the shown tab while it has the first invalid field', () => {
    const { form, tabs } = mount('', '');

    form.requestSubmit();

    expect(tabs.value).toBe('general');
    expect(document.activeElement).toBe(fieldOf('name'));
  });

  it('goes back to an earlier tab for its invalid field', () => {
    const { form, tabs } = mount('', 'Asia/Tokyo');

    tabs.value = 'region';
    form.requestSubmit();

    expect(tabs.value).toBe('general');
    expect(document.activeElement).toBe(fieldOf('name'));
  });
});
