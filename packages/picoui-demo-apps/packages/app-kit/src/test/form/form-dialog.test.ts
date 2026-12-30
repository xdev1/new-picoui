import { DataError, fields, inMemoryProvider, number, seed, text } from 'domain-spec';
import { describe, expect, it, vi } from 'vitest';

import type { FormAttempt, FormCloseAttempt } from 'picoui';

import { agendaItem, domain, meeting, organization, person } from '../../../../domain-spec/src/test/model.js';
import type { FormModel } from '../../main/form/form.js';
import { createForm } from '../../main/form/form.js';
import { formFieldsOf } from '../../main/form/form-fields.js';
import type { FormDialogOptions } from '../../main/form/open-form.js';
import { createOpenForm, prepareForm } from '../../main/form/open-form.js';
import type { ViewDialogs } from '../../main/shared/overlays.js';
import { createTexts } from '../../main/texts/texts.js';

// The forms without React: their content is a text, their dialogs a list of what the user does.

const texts = createTexts(undefined, {});
const room = fields({ name: text({ required: true }), seats: number({ step: 5 }) });

type Step = (form: FormModel) => { kind: 'close' | 'submit'; another?: boolean; discard?: boolean };

/** Opens a form, does the steps until one closes the dialog, and tells how each went. */
async function run(steps: readonly Step[], options: Partial<FormDialogOptions<string>> = {}) {
  const log: string[] = [];
  let form: FormModel | undefined;
  let canceled = false;

  async function* attempts(): AsyncGenerator<FormAttempt | FormCloseAttempt> {
    for (const step of steps) {
      const { kind, another = false, discard = false } = step(form!);
      let open = true;

      yield {
        kind,
        another,
        accept: () => {
          log.push('accept');
          open = another;
          canceled = kind === 'close';
        },
        reject: (note?: string) => log.push(note === undefined ? 'reject' : `reject: ${note}`),
        askDiscard: async () => {
          log.push('ask');

          return discard;
        },
      } as unknown as FormAttempt;

      if (!open) {
        return;
      }
    }
  }

  const dialogs = {
    form: () => ({
      [Symbol.asyncIterator]: attempts,
      // biome-ignore lint/suspicious/noThenProperty: a dialog's handle is one.
      then: (done: (answer: { canceled: boolean }) => unknown) => Promise.resolve({ canceled }).then(done),
    }),
  } as unknown as ViewDialogs<string>;

  const open = createOpenForm<string>({
    texts,
    dialogs,
    showForm: (model) => {
      form = model;

      return '';
    },
  });

  return { values: await open(room, { title: 'Room', ...options }), log };
}

const type = (name: string, step: ReturnType<Step>): Step => (form) => {
  form.core.change('name', name);

  return step;
};

describe('a form\'s dialog', () => {
  it('stays open while the form is invalid, and gives the values with the fixed ones', async () => {
    const submit = vi.fn();
    const { values, log } = await run([() => ({ kind: 'submit' }), type('Blue', { kind: 'submit' })], {
      fixed: { floor: 2 },
      submit,
    });

    expect(log).toEqual(['reject', 'accept']);
    expect(values).toEqual({ name: 'Blue', floor: 2 });
    expect(submit).toHaveBeenCalledExactlyOnceWith({ name: 'Blue', floor: 2 });
  });

  it('shows the backend\'s refusal as its note', async () => {
    const submit = vi.fn().mockRejectedValueOnce(new DataError('conflict'));
    const { values, log } = await run([type('Blue', { kind: 'submit' }), () => ({ kind: 'submit' })], { submit });

    expect(log).toEqual([`reject: ${texts.message({ key: 'conflict' })}`, 'accept']);
    expect(values).toEqual({ name: 'Blue' });
  });

  it('asks before it closes with changes', async () => {
    const { values, log } = await run([
      type('Blue', { kind: 'close' }),
      () => ({ kind: 'close', discard: true }),
    ]);

    expect(log).toEqual(['ask', 'reject', 'ask', 'accept']);
    expect(values).toBeUndefined();
  });

  it('closes at once without changes', async () => {
    expect((await run([() => ({ kind: 'close' })])).log).toEqual(['accept']);
  });

  it('starts anew for another one', async () => {
    const submit = vi.fn();
    let next: unknown;

    await run([
      type('Blue', { kind: 'submit', another: true }),
      (form) => {
        next = form.state().bindings['name']?.value;

        return { kind: 'close' };
      },
    ], { submit });

    expect(submit).toHaveBeenCalledOnce();
    expect(next).toBe('');
  });
});

describe('a form\'s fields', () => {
  it('are picoui\'s by their types, in the layout\'s rows', () => {
    const form = createForm(room, {}, texts);

    expect(formFieldsOf(form, [['name', 'seats']], texts, undefined)).toMatchObject([{
      kind: 'row',
      fields: [
        { field: 'text', bind: { label: 'Name', required: true }, settings: { disabled: false } },
        { field: 'number', settings: { step: 5 } },
      ],
    }]);
  });

  it('has a group under its heading, and the app\'s own field with its binding', () => {
    const form = createForm(organization, {}, texts);
    const render = (bind: unknown) => `Own ${(bind as { name: string }).name}`;

    expect(formFieldsOf(form, [{ field: 'website', render }, 'address'], texts, undefined)).toMatchObject([
      { kind: 'own', content: 'Own website' },
      {
        kind: 'group',
        heading: 'Address',
        fields: [{ key: 'address.street' }, { key: 'address.city' }, { field: 'choice' }],
      },
    ]);
  });

  it('disables what is only read', () => {
    expect(formFieldsOf(createForm(meeting, {}, texts), ['status'], texts, undefined))
      .toMatchObject([{ field: 'choice', settings: { disabled: true } }]);
  });

  it('finds a relation\'s records, limited by `among`', async () => {
    const data = inMemoryProvider(domain, {
      seed: [
        seed(organization, [{ id: 'o1', name: 'Acme' }, { id: 'o2', name: 'Other' }]),
        seed(person, [
          { id: 'p1', name: 'Ada', email: 'ada@example.com', organization: 'o1' },
          { id: 'p2', name: 'Alan', email: 'alan@example.com', organization: 'o2' },
        ]),
      ],
    });
    const form = createForm(agendaItem, { initial: { title: 'Budget' } }, texts);
    const [field] = formFieldsOf<string>(form, ['presenter'], texts, data);

    expect(field).toMatchObject({ field: 'relation', settings: { minQueryLength: 0 } });
    expect(field?.kind === 'field' && await field.settings.load?.('', new AbortController().signal))
      .toEqual([{ value: 'p1', label: 'Ada' }]);
  });
});

describe('a form', () => {
  it('is the same object until something changes, also its texts', () => {
    const form = createForm(room, {}, texts);
    const before = form.state();

    form.update(texts, undefined);
    expect(form.state()).toBe(before);

    form.update(createTexts(undefined, { name: 'Room name' }), undefined);
    expect(form.state().bindings['name']?.label).toBe('Room name');
  });

  it('focuses the first field with a message', async () => {
    document.body.innerHTML = '<form><span></span><input name="seats"><input name="name"></form>';

    const form = createForm(room, {}, texts);
    const end = form.attach(document.querySelector('span'));

    expect(await form.requestSubmit()).toEqual({ ok: false });
    expect((document.activeElement as HTMLInputElement).name).toBe('name');

    end();
    document.body.innerHTML = '';
  });

  it('has rows and sections, without the fixed fields; an empty one goes', async () => {
    let shown: unknown;

    await run([(form) => {
      const layout = [{ section: 'place', fields: [['name', 'seats']] }, { section: 'none', fields: [] }] as const;

      shown = formFieldsOf(form, layout, texts, undefined);

      return { kind: 'close' };
    }]);

    expect(shown).toMatchObject([{
      kind: 'group',
      heading: 'Place',
      fields: [{ kind: 'row', fields: [{ key: 'name' }, { key: 'seats' }] }],
    }]);

    const { content } = prepareForm<string>(
      room,
      { layout: [['name', 'seats'], { section: 'place', fields: ['seats'] }], fixed: { seats: 5 } },
      texts,
    );

    expect(content.layout).toEqual([['name']]);

    const tabs = [
      [{ section: 'who', fields: ['name'] }, { section: 'none', fields: [] }],
      { tab: 'size', fields: [{ section: 'room', fields: ['seats'] }] },
      { tab: 'empty', fields: [] },
    ] as const;

    expect(formFieldsOf(createForm(room, {}, texts), tabs, texts, undefined)).toMatchObject([
      { kind: 'beside', sections: [{ heading: 'Who', fields: [{ key: 'name' }] }] },
      { kind: 'tabs', tabs: [{ label: 'Size', fields: [{ heading: 'Room', fields: [{ key: 'seats' }] }] }] },
    ]);
  });
});
