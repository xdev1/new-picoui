import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { InjectionKey } from 'vue';
import { createApp, defineComponent, h, inject, nextTick, provide, ref } from 'vue';

import type { I18nAdapter, TextFieldElement } from '../../main/index.js';
import { createTheme } from '../../main/themes/index.js';
import type { DialogFormResult, DialogsController, ToastsController } from '../../main/vue/index.js';
import { AppRoot, DialogForm, TextField, useDialogs, useToasts } from '../../main/vue/index.js';
import { buttonLabels, click, closed, dialogHost, form, noteText, openDialog } from '../components/dialogs/helpers.js';
import { mount, unmount } from './helpers.js';

const companyKey: InjectionKey<string> = Symbol('company');

type Controllers = { dialogs: DialogsController; toasts: ToastsController };

// An app in an `AppRoot`, with something it provides; its dialogs and toasts.
function mountApp(): Controllers & { root: HTMLElement } {
  const into: Partial<Controllers> = {};

  const Grab = defineComponent(() => {
    into.dialogs = useDialogs();
    into.toasts = useToasts();

    return () => null;
  });

  const Company = defineComponent(() => {
    provide(companyKey, 'Acme');

    return () => h(AppRoot, null, { default: () => h(Grab) });
  });

  const root = mount(() => h(Company));

  return { ...(into as Controllers), root };
}

const Counter = defineComponent(() => {
  const company = inject(companyKey, 'none');
  const count = ref(0);

  return () =>
    h('button', { type: 'button', class: 'counter', onClick: () => count.value++ }, `${company} ${count.value}`);
});

// A form that validates and saves itself: its state is its own, the error at its field.
const NameForm = defineComponent({
  props: { save: { type: Function, required: true } },
  setup(props) {
    const name = ref('');
    const error = ref('');

    const confirm = async (): Promise<DialogFormResult> => {
      if (name.value === '') {
        error.value = 'A name, please.';

        return { ok: false };
      }

      return props.save(name.value);
    };

    return () =>
      h(DialogForm, { confirm, dirty: () => name.value !== '' }, {
        default: () =>
          h(TextField, {
            class: 'name',
            label: 'Name',
            error: error.value,
            modelValue: name.value,
            'onUpdate:modelValue': (value: string) => {
              name.value = value;
              error.value = '';
            },
          }),
      });
  },
});

async function type(text: string): Promise<void> {
  const field = document.querySelector<TextFieldElement>('.name')!;

  field.value = text;
  field.dispatchEvent(new Event('input'));
  await nextTick();
}

describe('the Vue dialogs and toasts', () => {
  it('throw outside an AppRoot', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    for (const use of [useDialogs, useToasts]) {
      const app = createApp(defineComponent(() => {
        use();

        return () => null;
      }));

      expect(() => app.mount(document.createElement('div'))).toThrow(/must be used inside an <AppRoot>/);
    }

    vi.restoreAllMocks();
  });

  it('mount a dialog in the AppRoot, with a component that keeps its state and gets what the app provides', async () => {
    const { dialogs, root } = mountApp();
    const handle = dialogs.info({ title: 'Info', content: Counter });

    await openDialog();
    expect(root.contains(dialogHost())).toBe(true);

    const counter = document.querySelector<HTMLButtonElement>('.counter')!;

    counter.click();
    await nextTick();
    expect(counter.textContent).toBe('Acme 1');

    handle.update({ title: 'Changed' });
    await nextTick();
    expect(document.querySelector('.counter')).toBe(counter);
    expect(counter.textContent).toBe('Acme 1');

    await click('OK');
    await handle;
    await closed();
    await vi.waitFor(() => expect(document.querySelector('.counter')).toBeNull());
  });

  it('render a function again with the reactive state it reads, a node with its props, and a DOM node', async () => {
    const { dialogs } = mountApp();
    const count = ref(1);
    const node = document.createElement('i');
    const handle = dialogs.info({
      title: h('em', 'Title'),
      intro: node,
      content: () => h('p', { class: 'count' }, `Count ${count.value}`),
    });

    await openDialog();
    await vi.waitFor(() => expect(document.querySelector('.count')!.textContent).toBe('Count 1'));
    expect(document.querySelector('em')!.textContent).toBe('Title');
    expect(node.isConnected).toBe(true);

    count.value = 2;
    await nextTick();
    expect(document.querySelector('.count')!.textContent).toBe('Count 2');
    handle.abort();
    await closed();
  });

  it('answer a form dialog with the data of its Vue fields', async () => {
    const { dialogs } = mountApp();
    const handle = dialogs.form({ title: 'Guest', content: () => h(TextField, { class: 'name', name: 'guest' }) });

    await openDialog();
    await type('Ada');
    await click('OK');

    const result = await handle;

    expect(result.canceled).toBe(false);
    expect(!result.canceled && result.data.string('guest')).toBe('Ada');
    await closed();
  });

  it('keep a form dialog with `process` open until the save worked', async () => {
    const { dialogs } = mountApp();
    const saved: string[] = [];
    const handle = dialogs.form({
      title: 'Guest',
      content: () => h(TextField, { class: 'name', name: 'guest' }),
      process: async ({ data }) => {
        saved.push(data.string('guest', ''));

        if (saved.length === 1) {
          throw new Error('The list is full.');
        }
      },
      errorText: (error) => (error as Error).message,
    });

    await openDialog();
    await type('Ada');
    await click('OK');
    await vi.waitFor(() => expect(noteText()).toBe('The list is full.'));
    expect(handle.pending).toBe(true);

    await click('OK');
    expect(await handle).toMatchObject({ canceled: false, action: 'confirm' });
    expect(saved).toEqual(['Ada', 'Ada']);
    await closed();
  });

  it('answer with what `process` returned, a prompt\'s too', async () => {
    const { dialogs } = mountApp();
    const created = dialogs.form({
      title: 'Guest',
      content: () => h(TextField, { class: 'name', name: 'guest' }),
      process: async ({ data }) => ({ seat: 12, guest: data.string('guest', '') }),
    });

    await openDialog();
    await type('Ada');
    await click('OK');

    const answer = await created;

    expect(answer).toMatchObject({ canceled: false, result: { seat: 12, guest: 'Ada' } });
    if (!answer.canceled) {
      const seat: number = answer.result.seat;

      expect(seat).toBe(12);
    }

    await closed();

    const renamed = dialogs.prompt({ value: 'Ada', process: ({ value }) => value.length });

    await openDialog();
    await click('OK');
    expect(await renamed).toMatchObject({ canceled: false, value: 'Ada', result: 3 });
    await closed();
  });

  it('ask before the user\'s input is lost, with `confirmDiscard`', async () => {
    const { dialogs } = mountApp();
    const handle = dialogs.form({
      title: 'Guest',
      content: () => h(TextField, { class: 'name', name: 'guest' }),
      confirmDiscard: true,
    });

    await openDialog();

    const input = await vi.waitFor(() => {
      const found = document.querySelector<TextFieldElement>('.name')?.shadowRoot?.querySelector('input');

      expect(found).toBeDefined();

      return found!;
    });

    await userEvent.click(input);
    await userEvent.keyboard('Ada');
    await click('Cancel');
    await vi.waitFor(() => expect(buttonLabels()).toEqual(['Discard', 'Keep editing']));
    expect(handle.pending).toBe(true);

    await click('Discard');
    expect(await handle).toEqual({ canceled: true, aborted: false });
    await closed();
  });

  it('hand a form dialog\'s attempts to a loop', async () => {
    const { dialogs } = mountApp();
    const names: string[] = [];
    const handle = dialogs.formAttempts({
      title: 'Guest',
      content: () => h(TextField, { class: 'name', name: 'guest' }),
    });

    void (async () => {
      for await (const attempt of handle) {
        names.push(attempt.data.string('guest', ''));

        if (names.length === 1) {
          attempt.reject('The list is full.');
        } else {
          attempt.accept();
        }
      }
    })();

    await openDialog();
    await type('Ada');
    await click('OK');
    await vi.waitFor(() => expect(noteText()).toBe('The list is full.'));

    await click('OK');
    expect(await handle).toMatchObject({ canceled: false, action: 'confirm' });
    expect(names).toEqual(['Ada', 'Ada']);
    await closed();
  });

  it('show a toast with Vue content, and take it away with the AppRoot', async () => {
    const { toasts, dialogs } = mountApp();

    toasts.info({ title: 'Saved', message: () => h('b', { class: 'toast-content' }, 'Done') });
    await vi.waitFor(() => expect(document.querySelector('.toast-content')!.textContent).toBe('Done'));

    const handle = dialogs.confirm({ title: 'Sure?', content: Counter });

    await openDialog();
    unmount();
    expect((await handle).canceled).toBe(true);
    expect(document.querySelector('.toast-content')).toBeNull();
  });

  it('confirm a dialog by its DialogForm: invalid, a failed save, saved', async () => {
    const { dialogs } = mountApp();
    const save = vi.fn<(name: string) => Promise<DialogFormResult>>()
      .mockResolvedValueOnce({ ok: false, error: 'The server is down.' })
      .mockResolvedValueOnce({ ok: true });
    const handle = dialogs.form({ title: 'Name', content: h(NameForm, { save }) });

    await openDialog();
    await vi.waitFor(() => expect(form()!.noValidate).toBe(true));

    await click('OK');
    await vi.waitFor(() => expect(document.querySelector<TextFieldElement>('.name')!.error).toBe('A name, please.'));
    await vi.waitFor(() => expect(document.activeElement).toBe(document.querySelector('.name')));
    expect(save).not.toHaveBeenCalled();

    await type('Ada');
    await click('OK');
    await vi.waitFor(() => expect(noteText()).toContain('The server is down.'));
    expect(handle.pending).toBe(true);

    await click('OK');
    expect((await handle).canceled).toBe(false);
    expect(save).toHaveBeenCalledTimes(2);
    await closed();
  });
});

// The texts of the inner `AppRoot`.
const german: I18nAdapter = {
  currentLocale: () => 'de-DE',
  translate: (_namespace, key) => ({ toastDismiss: 'Schließen', dialogButtonOk: 'Gut' })[key] ?? null,
};

const darkCard = createTheme({ fieldBackgroundColor: 'rgb(1, 2, 3)' });

// An app's `AppRoot` with a micro-app's `AppRoot` inside it, with texts and a theme of its own.
function mountNested(): { outer: Controllers; inner: Controllers; withInner: { value: boolean } } {
  const outer: Partial<Controllers> = {};
  const inner: Partial<Controllers> = {};
  const withInner = ref(true);

  const grab = (into: Partial<Controllers>) =>
    defineComponent(() => {
      into.dialogs = useDialogs();
      into.toasts = useToasts();

      return () => null;
    });

  const GrabOuter = grab(outer);
  const GrabInner = grab(inner);

  mount(() =>
    h(AppRoot, null, {
      default: () => [
        h(GrabOuter),
        withInner.value ? h(AppRoot, { i18n: german, theme: darkCard }, { default: () => h(GrabInner) }) : null,
      ],
    })
  );

  return { outer: outer as Controllers, inner: inner as Controllers, withInner };
}

const toastHosts = () => [...document.querySelectorAll<HTMLElement>('.toasts-container [data-id]')];

describe('the dialogs and toasts of nested AppRoots', () => {
  it('a dialog belongs to the nearest AppRoot: mounted in it, with its texts', async () => {
    const { inner } = mountNested();
    const handle = inner.dialogs.info({ content: 'Hallo' });

    await openDialog();

    const providers = [...document.querySelectorAll('*')].filter((each) =>
      each.localName.startsWith('internal-app-root-')
    );

    expect(providers[1]!.contains(dialogHost()!)).toBe(true);
    await click('Gut');
    await handle;
  });

  it('the toasts of both are in one stack, each with the texts and the theme of its AppRoot', async () => {
    const { outer, inner } = mountNested();

    outer.toasts.info('Outer');
    inner.toasts.info('Inner');
    await vi.waitFor(() => expect(toastHosts()).toHaveLength(2));

    expect(document.querySelectorAll('.toasts-container')).toHaveLength(1);

    const [outerToast, innerToast] = toastHosts();

    expect(outerToast!.getAttribute('dismiss-label')).toBe('Dismiss notification');
    expect(innerToast!.getAttribute('dismiss-label')).toBe('Schließen');
    await vi.waitFor(() => expect(getComputedStyle(innerToast!).backgroundColor).toBe('rgb(1, 2, 3)'));
    expect(getComputedStyle(outerToast!).backgroundColor).not.toBe('rgb(1, 2, 3)');
  });

  it('an inner AppRoot that goes takes its toasts and aborts its dialogs; the stack stays', async () => {
    const { outer, inner, withInner } = mountNested();
    const handle = inner.dialogs.confirm({ content: 'Weiter?' });

    outer.toasts.info({ message: 'Outer', duration: Infinity });
    inner.toasts.info({ message: 'Inner', duration: Infinity });
    await openDialog();
    withInner.value = false;
    await nextTick();

    expect(await handle).toEqual({ canceled: true, aborted: true });
    await vi.waitFor(
      () => expect(toastHosts().map((toast) => toast.textContent)).toEqual([expect.stringContaining('Outer')]),
      {
        timeout: 3000,
      },
    );
  });
});
