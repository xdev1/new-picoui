import { afterEach, describe, expect, it, vi } from 'vitest';

import { selectColumnEditor, textColumnEditor } from '../../../main/index.js';
import type { Person } from './fixture.js';
import {
  allPeople,
  click,
  find,
  inside,
  mountTable,
  peopleSource,
  placed,
  rowKeys,
  settle,
  texts,
  typeInto,
} from './fixture.js';

const columns = [
  { key: 'name' as const, edit: textColumnEditor() },
  { key: 'city' as const, edit: selectColumnEditor({ options: ['Berlin', 'Paris'] }) },
  { key: 'age' as const },
];

const first = allPeople[0] as Person;

afterEach(() => document.body.replaceChildren());

describe('editing a row', () => {
  it('opens a form over the table, which is inert, with a field per editable column', async () => {
    const { table, controller } = await mountTable<Person>({
      source: peopleSource().source,
      columns: columns,
      saveRow: () => {},
    });

    controller.editRow(first);
    await settle();

    const form = find(table, '[data-edit-form]');
    expect(form.querySelector('.data-table__edit-title')?.textContent).toBe('Edit row');

    expect(form.closest('[role="table"]')).toBeNull();
    expect(find(table, '.data-table__table-area').hasAttribute('inert')).toBe(true);
    // The edited row stays where it is.
    expect(find(table, '[role="row"][data-row-key="p1"]')).not.toBeNull();
    expect([...form.querySelectorAll<HTMLElement>('[data-edit-key]')].map((field) => field.dataset['editKey']))
      .toEqual(['name', 'city']);
    expect(find<HTMLInputElement>(form, '[data-edit-key="name"] .data-table__editor').value).toBe('Person 01');
    expect(find<HTMLInputElement>(form, '[data-edit-key="city"] .data-table__editor').value).toBe('Berlin');
  });

  it('saves nothing while a required field is empty, which says so itself', async () => {
    const saveRow = vi.fn();
    const { table, controller } = await mountTable<Person>({
      source: peopleSource().source,
      columns: [{ key: 'name', edit: textColumnEditor({ required: true }) }],
      saveRow,
    });

    controller.editRow(first);
    await settle();
    await typeInto(find(table, '[data-edit-key="name"] .data-table__editor'), '');
    await click(find(table, '[data-edit-save]'));

    const field = find<HTMLElement & { validity: ValidityState }>(table, '[data-edit-key="name"] .data-table__editor');

    expect(saveRow).not.toHaveBeenCalled();
    expect(field.validity.valueMissing).toBe(true);
    expect(field.shadowRoot!.querySelector('[part~="error"]')!.textContent).not.toBe('');
  });

  it('saves the draft, shows the saved row and closes the form', async () => {
    const saveRow = vi.fn((_row: Person, draft: Person) => ({ ...draft, age: 99 }));
    const { table, controller } = await mountTable<Person>({
      source: peopleSource().source,
      columns: columns,
      saveRow,
    });

    controller.editRow(first);
    await settle();
    await typeInto(find(table, '[data-edit-key="name"] .data-table__editor'), 'Renamed');
    await click(find(table, '[data-edit-save]'));

    expect(saveRow).toHaveBeenCalledWith(first, { ...first, name: 'Renamed' });
    expect(inside(table).querySelector('[data-edit-form]')).toBeNull();
    expect(texts(table, '[role="row"][data-row-key="p1"] .data-table__cell:not([data-actions])')).toEqual([
      'Renamed',
      'Berlin',
      '99',
    ]);
  });

  it('drops the draft on Cancel and on Escape', async () => {
    const saveRow = vi.fn();
    const { table, controller } = await mountTable<Person>({
      source: peopleSource().source,
      columns: columns,
      saveRow,
    });

    controller.editRow(first);
    await settle();
    await typeInto(find(table, '[data-edit-key="name"] .data-table__editor'), 'Renamed');
    await click(find(table, '[data-edit-cancel]'));

    expect(inside(table).querySelector('[data-edit-form]')).toBeNull();
    expect(texts(table, '[role="row"][data-row-key="p1"] .data-table__cell')[0]).toBe('Person 01');

    controller.editRow(first);
    await settle();
    find(table, '[data-edit-form]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await settle();

    expect(inside(table).querySelector('[data-edit-form]')).toBeNull();
    expect(saveRow).not.toHaveBeenCalled();
  });

  it('saves on Enter in a text input', async () => {
    const saveRow = vi.fn();
    const { table, controller } = await mountTable<Person>({
      source: peopleSource().source,
      columns: columns,
      saveRow,
    });

    controller.editRow(first);
    await settle();

    const field = find(table, '[data-edit-key="name"] .data-table__editor');
    const input = find(field.shadowRoot!, 'input');

    await typeInto(field, 'Renamed');
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true, cancelable: true }),
    );
    await settle();

    expect(saveRow).toHaveBeenCalledOnce();
  });

  it('closes without a save when nothing was changed', async () => {
    const saveRow = vi.fn();
    const { table, controller } = await mountTable<Person>({
      source: peopleSource().source,
      columns: columns,
      saveRow,
    });

    controller.editRow(first);
    await settle();
    await click(find(table, '[data-edit-save]'));

    expect(saveRow).not.toHaveBeenCalled();
    expect(inside(table).querySelector('[data-edit-form]')).toBeNull();
  });

  it('keeps the form with the message of a failed save', async () => {
    const { table, controller } = await mountTable<Person>({
      source: peopleSource().source,
      columns: columns,
      saveRow: () => Promise.reject(new Error('The name is taken')),
    });

    controller.editRow(first);
    await settle();
    await typeInto(find(table, '[data-edit-key="name"] .data-table__editor'), 'Renamed');
    await click(find(table, '[data-edit-save]'));

    expect(find(table, '[data-edit-form] [role="alert"]').textContent).toBe('The name is taken');
  });

  it('has a select editor that cannot be cleared, and takes an option for the empty value', async () => {
    const saveRow = vi.fn();

    const { table, controller } = await mountTable<Person>({
      source: peopleSource().source,
      columns: [{
        key: 'city',
        edit: selectColumnEditor({ options: [{ value: '', label: 'Unknown' }, 'Berlin', 'Paris'] }),
      }],
      saveRow,
    });

    controller.editRow(first);
    await settle();

    const select = find<HTMLElement & { value: string; values: readonly string[]; required: boolean }>(
      table,
      '[data-edit-key="city"] .data-table__editor',
    );

    expect(select.required).toBe(true);
    expect(select.shadowRoot!.querySelector('[part="required-mark"]')).not.toBeNull();

    select.values = [''];
    select.dispatchEvent(new Event('change', { bubbles: true }));
    await settle();

    expect(
      find<HTMLElement & { values: readonly string[] }>(table, '[data-edit-key="city"] .data-table__editor').values,
    )
      .toEqual(['']);

    await click(find(table, '[data-edit-save]'));

    expect(saveRow).toHaveBeenCalledWith(first, { ...first, city: '' });
  });

  it('has a field for an edit field that is no column', async () => {
    const { table, controller } = await mountTable<Person>({
      source: peopleSource().source,
      columns: [{ key: 'name' }],
      editFields: [{ key: 'city', label: 'Town', edit: textColumnEditor() }],
      saveRow: () => {},
    });

    controller.editRow(first);
    await settle();

    expect(find<HTMLInputElement & { label: string }>(table, '[data-edit-key="city"] .data-table__editor').label).toBe(
      'Town',
    );
  });

  it('takes an editor of the app: a node, told the changes', async () => {
    const saveRow = vi.fn();

    const { table, controller } = await mountTable<Person>({
      source: peopleSource().source,
      columns: [{
        key: 'age',
        edit: ({ value, change }) => {
          const input = document.createElement('input');

          input.type = 'number';
          input.value = String(value);
          input.addEventListener('input', () => change({ age: Number(input.value) }));

          return input;
        },
      }],
      saveRow,
    });

    controller.editRow(first);
    await settle();

    const input = placed<HTMLInputElement>(table, '[data-edit-key="age"]', 'input');

    input.value = '41';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();

    expect(placed(table, '[data-edit-key="age"]', 'input')).toBe(input);

    await click(find(table, '[data-edit-save]'));

    expect(saveRow).toHaveBeenCalledWith(first, { ...first, age: 41 });
  });
});

describe('adding a row', () => {
  it('opens the form below the title, and shows the created row first', async () => {
    const createRow = vi.fn((draft: Person) => ({ ...draft, id: 'new' }));
    const { table, controller } = await mountTable<Person>({
      source: peopleSource().source,
      columns: columns,
      createRow,
    }, { 'page-size': '5' });

    controller.addRow({ id: '', name: '', age: 30, city: 'Paris' });
    await settle();

    const form = find(table, '[data-edit-form]');

    expect(form.closest('[role="table"]')).toBeNull();
    expect(form.querySelector('.data-table__edit-title')?.textContent).toBe('New row');
    expect(find(table, '.data-table__table-area').hasAttribute('inert')).toBe(true);
    expect(find(table, '.data-table__toolbar').hasAttribute('inert')).toBe(true);
    expect(form.parentElement?.nextElementSibling).toBe(find(table, '.data-table__toolbar'));

    await typeInto(find(table, '[data-edit-key="name"] .data-table__editor'), 'Newcomer');
    await click(find(table, '[data-edit-save]'));

    expect(createRow).toHaveBeenCalledWith({ id: '', name: 'Newcomer', age: 30, city: 'Paris' });
    expect(rowKeys(table)[0]).toBe('new');
    expect(inside(table).querySelector('[data-edit-form]')).toBeNull();
  });
});
