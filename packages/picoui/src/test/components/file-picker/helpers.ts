import { expect, vi } from 'vitest';

import type { DialogElement, FilePickerElement, FilePickerEntry, FilePickerService } from '../../../main/index.js';

export { files, hookPicker, inside, row, shown, storage };

const files: readonly FilePickerEntry[] = [
  { id: 'a', kind: 'file', name: 'Annual report.pdf' },
  { id: 'b', kind: 'file', name: 'Budget.xlsx' },
];

// A storage of two files, wherever it is asked.
const storage = (): FilePickerService => ({ list: () => Promise.resolve(files) });

const inside = <E extends Element = HTMLElement>(picker: FilePickerElement, selector: string) =>
  picker.shadowRoot!.querySelector<E>(selector)!;

const row = (picker: FilePickerElement, name: string) =>
  [...picker.shadowRoot!.querySelectorAll<HTMLElement>('.row')]
    .find((each) => each.querySelector('.name')!.textContent === name)!;

// The picker a framework's hook made: the one element under the hook's internal tag.
const hookPicker = () =>
  [...document.querySelectorAll<FilePickerElement>('*')].find((each) =>
    /^internal-file-picker-\d+$/.test(each.localName)
  );

// Waits until the hook's picker is open, with its entries listed.
async function shown(): Promise<FilePickerElement> {
  await vi.waitFor(() => {
    const picker = hookPicker()!;

    expect(inside<DialogElement>(picker, '.dialog').shadowRoot!.querySelector('dialog')!.open).toBe(true);
    expect(inside(picker, '.message, .row').textContent).not.toBe('Loading…');
  });

  return hookPicker()!;
}
