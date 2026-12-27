import { afterEach, expect, it, vi } from 'vitest';

import type { SelectFieldElement } from 'picoui';

import { PagePlayground } from '../explorer/upload-manager/playground/playground.js';
import type { UploadManagerElement } from '../main/index.js';

customElements.define('test-upload-manager-playground', PagePlayground);

afterEach(() => document.body.replaceChildren());

it('shows the element with the settings of its controls; its sample files are uploaded, and stay', async () => {
  const playground = document.body.appendChild(document.createElement('test-upload-manager-playground'));
  const manager = playground.querySelector<UploadManagerElement>('ui-upload-manager')!;
  const [position, mode] = playground.querySelectorAll<SelectFieldElement>('ui-select-field');
  // The range of the items is in the table's pagination.
  const text = () => {
    const table = manager.shadowRoot!.querySelector('[part="table"]')!.shadowRoot!;

    return table.querySelector('.data-table__pagination')?.shadowRoot?.textContent ?? '';
  };

  const choose = (field: SelectFieldElement, value: string) => {
    field.value = value;
    field.dispatchEvent(new Event('change'));
  };

  await vi.waitFor(() => expect(text()).toContain('of 120'), { timeout: 3000 });
  playground.querySelector<HTMLElement>('[data-part="samples"]')!.click();
  await vi.waitFor(() => expect(text()).toContain('of 123'), { timeout: 8000 });
  expect(playground.querySelector('[data-part="call"]')!.textContent).toContain('upload("A new');

  choose(mode!, 'staged');
  choose(position!, 'drawer');
  expect([manager.uploadMode, manager.uploadPosition]).toEqual(['staged', 'drawer']);
  await vi.waitFor(() => expect(text()).toContain('of 123'), { timeout: 3000 });
});
