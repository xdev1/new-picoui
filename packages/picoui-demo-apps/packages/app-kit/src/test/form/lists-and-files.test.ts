import { describe, expect, it, vi } from 'vitest';

import type { FileItem } from 'picoui';

import type { FormModel, FormOptions } from '../../main/form/form.js';
import { createForm } from '../../main/form/form.js';
import { formFieldsOf } from '../../main/form/form-fields.js';
import { DataError, inMemoryFiles } from '../../main/index.js';
import { createTexts } from '../../main/texts/texts.js';
import { order } from './order.js';

const texts = createTexts(undefined, {});

const record = {
  id: 'o1',
  title: 'First',
  note: 'Old',
  lines: [{ product: 'p1', quantity: 2 }, { product: 'p2', quantity: 5 }],
  papers: [{ id: 'f1', name: 'a.pdf' }],
  refs: { 'lines.product': [{ id: 'p1', title: 'Pen' }, { id: 'p2', title: 'Ink' }] },
};

const formWith = (options: FormOptions = {}): FormModel => createForm(order, options, texts);
const linesOf = (form: FormModel) => form.lists.get('lines')!;
const lineOf = (form: FormModel, index: number) => linesOf(form).items()[index]!.form;
const pathsOf = (form: FormModel) => formFieldsOf(form, undefined, texts, undefined).map(({ key }) => key);

describe('a field that is only asked for on a condition', () => {
  it('shows, counts and has a value only then', () => {
    const form = formWith({ initial: { ...record, status: 'open', reason: 'Old reason' } });

    expect(pathsOf(form)).not.toContain('reason');
    expect(form.valid()).toBe(true);
    expect(form.core.typed()).toMatchObject({ reason: undefined });

    form.core.change('status', 'cancelled');
    expect(pathsOf(form)).toContain('reason');
    expect(form.values()).toMatchObject({ reason: 'Old reason' });

    form.core.change('reason', '');
    expect(form.valid()).toBe(false);
  });
});

describe('an emptied field', () => {
  it('is among the values, so it clears the record\'s', async () => {
    const submit = vi.fn();
    const form = formWith({ initial: record, submit: (values) => submit({ ...record, ...values }) });

    form.core.change('note', '');
    await form.requestSubmit();

    expect(submit.mock.calls[0]?.[0].note).toBeUndefined();
  });
});

describe('a list in a form', () => {
  it('starts with the record\'s items, unchanged, their relations with titles', () => {
    const form = formWith({ initial: record });

    expect(form.changed()).toBe(false);
    expect(form.valid()).toBe(true);
    expect(lineOf(form, 1).refs).toEqual({ product: [{ id: 'p2', title: 'Ink' }] });
    expect(lineOf(form, 1).state().bindings['quantity']).toMatchObject({ name: 'lines.1.quantity', value: 5 });
  });

  it('has as many items as it needs in a new record, with their defaults', () => {
    const form = formWith();

    expect(linesOf(form).items()).toHaveLength(1);
    expect(form.values()).toMatchObject({ lines: [{ quantity: 1 }] });
    expect(form.changed()).toBe(false);
  });

  it('changes with its items', () => {
    const form = formWith({ initial: record });
    const listener = vi.fn();

    form.subscribe(listener);
    lineOf(form, 0).core.change('quantity', 3);

    expect(listener).toHaveBeenCalled();
    expect(form.changed()).toBe(true);
    expect(form.values()).toMatchObject({ lines: [{ product: 'p1', quantity: 3 }, { product: 'p2' }] });

    linesOf(form).remove(linesOf(form).items()[0]!.key);
    expect(form.values()).toMatchObject({ lines: [{ product: 'p2', quantity: 5 }] });
    expect(lineOf(form, 0).state().bindings['quantity']?.name).toBe('lines.0.quantity');

    linesOf(form).add();
    expect(form.values()['lines']).toEqual([{ product: 'p2', quantity: 5 }, { quantity: 1 }]);
    expect(form.valid()).toBe(false);

    form.reset();
    expect(form.changed()).toBe(false);
    expect(linesOf(form).items()).toHaveLength(2);
  });

  it('is refused with a wrong item, and with too few', async () => {
    const submit = vi.fn();
    const form = formWith({ initial: record, submit });

    lineOf(form, 1).core.change('quantity', 0);
    expect(await form.requestSubmit()).toEqual({ ok: false });
    expect(lineOf(form, 1).state().bindings['quantity']?.error).toBe('The value must be at least 1.');

    linesOf(form).items().forEach(({ key }) => linesOf(form).remove(key));
    await form.requestSubmit();
    expect(form.state().bindings['lines']?.error).toBe('Please add at least 1 item.');
    expect(submit).not.toHaveBeenCalled();
  });

  it('shows the backend\'s message on the item\'s field', async () => {
    const form = formWith({
      initial: record,
      submit: () => {
        throw new DataError('invalid', { fields: { 'lines.1.quantity': { key: 'Too many' } } });
      },
    });

    expect(await form.requestSubmit()).toEqual({ ok: false });
    expect(lineOf(form, 1).state().bindings['quantity']?.error).toBe('Too many');
  });
});

describe('files in a form', () => {
  const upload = async (form: FormModel, name: string): Promise<FileItem> => {
    const file = new File(['x'], name);
    const result = await form.files.get('papers')!.upload({
      file,
      signal: new AbortController().signal,
      onProgress: () => {},
    });

    return { id: name, file, status: 'done', progress: 1, result: result as string };
  };

  it('are those the record has and the uploaded ones', async () => {
    const store = inMemoryFiles();
    const form = formWith({ initial: record, files: () => store });
    const papers = form.files.get('papers')!;
    const item = await upload(form, 'b.pdf');

    papers.change([item]);
    expect(form.values()['papers']).toMatchObject([{ id: 'f1' }, { name: 'b.pdf' }]);
    expect(papers.kept()).toMatchObject([{ id: 'f1' }]);

    papers.removeKept('f1');
    expect(form.values()['papers']).toMatchObject([{ name: 'b.pdf' }]);
  });

  it('are discarded unless they were saved', async () => {
    const store = inMemoryFiles();
    const discard = vi.spyOn(store, 'discard');
    const form = formWith({ initial: record, files: () => store });
    const saved = await upload(form, 'b.pdf');
    const removed = await upload(form, 'c.pdf');

    form.files.get('papers')!.change([saved, removed]);
    form.files.get('papers')!.change([saved]);
    expect(await form.requestSubmit()).toEqual({ ok: true });

    form.release();
    expect(discard.mock.calls).toMatchObject([[[{ name: 'c.pdf' }]]]);
  });
});
