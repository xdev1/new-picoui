import { createContext, useContext, useState } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

import type { I18nAdapter, TextFieldElement } from '../../main/index.js';
import type { DialogFormResult, DialogsController, ToastsController } from '../../main/react/index.js';
import { AppRoot, DialogForm, TextField, useDialogs, useToasts } from '../../main/react/index.js';
import { useInFormDialog } from '../../main/react/internal.js';
import { createTheme } from '../../main/themes/index.js';
import {
  buttonLabels,
  click,
  clickFooterCheckbox,
  closed,
  dialogHost,
  form,
  noteText,
  openDialog,
} from '../components/dialogs/helpers.js';

const Company = createContext('none');

let root: Root | null = null;

afterEach(() => {
  root?.unmount();
  root = null;
  document.body.replaceChildren();
});

type Controllers = { dialogs: DialogsController; toasts: ToastsController };

type GrabProps = {
  into: Partial<Controllers>;
};

function Grab({ into }: GrabProps) {
  into.dialogs = useDialogs();
  into.toasts = useToasts();

  return null;
}

// An app in an `AppRoot`, with a context of its own; its dialogs and toasts. `onUncaughtError`: for an error a render
// is expected to throw.
async function mount(onUncaughtError?: (error: unknown) => void): Promise<Controllers> {
  const into: Partial<Controllers> = {};
  const host = document.createElement('div');

  document.body.append(host);
  root = createRoot(host, onUncaughtError === undefined ? {} : { onUncaughtError });

  root.render(
    <Company value="Acme">
      <AppRoot>
        <Grab into={into} />
      </AppRoot>
    </Company>,
  );

  await vi.waitFor(() => expect(into.dialogs).toBeDefined());

  return into as Controllers;
}

function Counter() {
  const company = useContext(Company);
  const [count, setCount] = useState(0);

  return (
    <button type="button" className="counter" onClick={() => setCount(count + 1)}>
      {company} {count}
    </button>
  );
}

type NameFormProps = {
  save: (name: string) => Promise<DialogFormResult>;
};

// A form that validates and saves itself: its state is its own, the error at its field.
function NameForm({ save }: NameFormProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const confirm = async (): Promise<DialogFormResult> => {
    if (name === '') {
      setError('A name, please.');

      return { ok: false };
    }

    return save(name);
  };

  return (
    <DialogForm confirm={confirm} dirty={() => name !== ''}>
      <TextField
        className="name"
        label="Name"
        required
        value={name}
        error={error}
        onChange={(value) => {
          setName(value);
          setError('');
        }}
      />
    </DialogForm>
  );
}

// A form that is valid for the browser and shows its own error some frames after its `confirm`.
function LateErrorForm() {
  const [error, setError] = useState('');

  const confirm = (): DialogFormResult => {
    setTimeout(() => setError('Too short.'), 50);

    return { ok: false };
  };

  return (
    <DialogForm confirm={confirm}>
      <TextField className="late" label="Name" defaultValue="Al" error={error} />
    </DialogForm>
  );
}

// A form that confirms its dialog and knows nothing of its own changes.
function PlainForm() {
  return (
    <DialogForm confirm={() => ({ ok: true })}>
      <TextField className="plain" name="name" label="Name" defaultValue="Audit" />
    </DialogForm>
  );
}

// Types at the end of a field's text, as the user does.
async function typeInto(selector: string, keys: string): Promise<void> {
  const field = await vi.waitFor(() => {
    const found = document.querySelector<TextFieldElement>(selector);

    expect(found).not.toBeNull();

    return found!;
  });

  await userEvent.click(field.shadowRoot!.querySelector('input')!);
  await userEvent.keyboard(`{End}${keys}`);
}

// Whether an element is inside the `AppRoot`'s provider element.
function inAppRoot(element: Element): boolean {
  for (let each: Element | null = element; each !== null; each = each.parentElement) {
    if (each.localName.startsWith('internal-app-root-')) {
      return true;
    }
  }

  return false;
}

const counter = () => document.querySelector<HTMLButtonElement>('.counter');

const toastTexts = () =>
  [...document.querySelectorAll('.toasts-container [data-id]')].map((toast) => toast.textContent);

describe('the dialogs and toasts of an AppRoot', () => {
  it('a hook outside an AppRoot throws', () => {
    const host = document.createElement('div');
    const errors: unknown[] = [];

    root = createRoot(host, { onUncaughtError: (error) => errors.push(error) });
    root.render(<Grab into={{}} />);

    return vi.waitFor(() => expect(String(errors[0])).toContain('useDialogs() must be used inside an <AppRoot>'));
  });

  it('a dialog is mounted in the AppRoot, with React content in the app\'s tree that keeps its state', async () => {
    const { dialogs } = await mount();
    const handle = dialogs.confirm({ title: <em className="title">Sure?</em>, content: <Counter /> });

    await openDialog();
    await vi.waitFor(() => expect(counter()?.textContent).toBe('Acme 0'));
    expect(inAppRoot(dialogHost()!)).toBe(true);
    expect(document.querySelector('.title')!.textContent).toBe('Sure?');

    counter()!.click();
    await vi.waitFor(() => expect(counter()!.textContent).toBe('Acme 1'));

    // Another title: the content stays, with its state.
    handle.update({ title: 'Really?' });
    await vi.waitFor(() => expect(document.querySelector('.title')).toBeNull());
    expect(counter()!.textContent).toBe('Acme 1');

    await click('OK');
    expect((await handle).canceled).toBe(false);
    await closed();
    // Its content goes with it.
    await vi.waitFor(() => expect(counter()).toBeNull(), { timeout: 3000 });
  });

  it('a form dialog of this package\'s React fields answers with their data', async () => {
    const { dialogs } = await mount();
    const handle = dialogs.form({
      title: 'New board',
      content: <TextField name="name" label="Name" defaultValue="Audit" />,
    });

    await openDialog();
    await vi.waitFor(() => expect(document.querySelector('[name="name"]')).not.toBeNull());
    await click('OK');

    const answer = await handle;

    expect(answer.canceled).toBe(false);

    if (!answer.canceled) {
      expect(answer.data.string('name')).toBe('Audit');
    }
  });

  it('a form dialog with `process` stays open until the save worked', async () => {
    const { dialogs } = await mount();
    const saved: string[] = [];
    const handle = dialogs.form({
      title: 'New board',
      content: <TextField name="name" label="Name" defaultValue="Audit" />,
      process: async ({ data }) => {
        saved.push(data.string('name', ''));

        if (saved.length === 1) {
          throw new Error('The name is taken.');
        }
      },
      errorText: (error) => (error as Error).message,
    });

    await openDialog();
    await vi.waitFor(() => expect(document.querySelector('[name="name"]')).not.toBeNull());
    await click('OK');
    await vi.waitFor(() => expect(noteText()).toBe('The name is taken.'));
    expect(handle.pending).toBe(true);

    await click('OK');
    expect(await handle).toMatchObject({ canceled: false, action: 'confirm' });
    expect(saved).toEqual(['Audit', 'Audit']);
  });

  it('the answer has what `process` returned as its `result`, a prompt\'s too', async () => {
    const { dialogs } = await mount();
    const created = dialogs.form({
      title: 'New board',
      content: <TextField name="name" label="Name" defaultValue="Audit" />,
      process: async ({ data }) => ({ id: 7, name: data.string('name', '') }),
    });

    await openDialog();
    await vi.waitFor(() => expect(document.querySelector('[name="name"]')).not.toBeNull());
    await click('OK');

    const answer = await created;

    expect(answer).toMatchObject({ canceled: false, result: { id: 7, name: 'Audit' } });
    if (!answer.canceled) {
      const id: number = answer.result.id;

      expect(id).toBe(7);
    }

    await closed();

    const renamed = dialogs.prompt({
      title: <b>Rename board</b>,
      value: 'Audit',
      selection: [0, 2],
      process: ({ value }) => value.length,
    });

    await openDialog();
    await click('OK');

    const text = await renamed;

    expect(text).toMatchObject({ canceled: false, value: 'Audit', result: 5 });
    if (!text.canceled) {
      const length: number = text.result;

      expect(length).toBe(5);
    }
  });

  it('a form dialog with `confirmDiscard` asks before the user\'s input is lost', async () => {
    const { dialogs } = await mount();
    const clean = dialogs.form({
      content: <TextField className="plain" name="name" label="Name" defaultValue="Audit" />,
      confirmDiscard: true,
    });

    await openDialog();
    await click('Cancel');
    expect(await clean).toEqual({ canceled: true, aborted: false });
    await closed();

    const changed = dialogs.form({
      content: <TextField className="plain" name="name" label="Name" defaultValue="Audit" />,
      confirmDiscard: true,
    });

    await openDialog();
    await typeInto('.plain', '!');
    await click('Cancel');
    await vi.waitFor(() => expect(buttonLabels()).toEqual(['Discard', 'Keep editing']));
    expect(changed.pending).toBe(true);
    await click('Discard');
    expect(await changed).toEqual({ canceled: true, aborted: false });
  });

  it('a DialogForm without `dirty` leaves the question to its dialog\'s `confirmDiscard`', async () => {
    const { dialogs } = await mount();
    const handle = dialogs.form({ content: <PlainForm />, confirmDiscard: true });

    await openDialog();
    await vi.waitFor(() => expect(form()!.noValidate).toBe(true));
    await typeInto('.plain', '!');
    await click('Cancel');
    await vi.waitFor(() => expect(buttonLabels()).toEqual(['Discard', 'Keep editing']));
    await click('Keep editing');
    await vi.waitFor(() => expect(buttonLabels()).toEqual(['OK', 'Cancel']));

    await click('OK');
    expect(await handle).toMatchObject({ canceled: false, action: 'confirm' });
  });

  it('a decide dialog with `answerRequired` has no Cancel; the types of what has no effect', async () => {
    const { dialogs } = await mount();
    const handle = dialogs.decide({ content: <b>Keep the draft?</b>, answerRequired: true });

    await openDialog();
    expect(buttonLabels()).toEqual(['Yes', 'No']);
    await click('Yes');

    const answer = await handle;

    expect(answer).toMatchObject({ canceled: false, action: 'confirm' });
    if (answer.canceled) {
      const wasAborted: true = answer.aborted;

      void wasAborted;
    }

    const check = (): void => {
      const content = <TextField name="name" />;

      // @ts-expect-error: there is no Cancel to name
      void dialogs.decide({ content, answerRequired: true, buttons: { cancel: 'Later' } });
      // @ts-expect-error: `errorText` needs `process`
      void dialogs.form({ content, errorText: 'Not saved.' });
      // @ts-expect-error: `errorText` needs `process`
      void dialogs.prompt({ errorText: 'Not renamed.' });
      // @ts-expect-error: with `guardClose` the loop decides about closing
      void dialogs.formAttempts({ content, guardClose: true, confirmDiscard: true });

      void dialogs.form({ content }).then((result) => {
        if (!result.canceled) {
          // @ts-expect-error: no `process`, no result
          const none: number = result.result;

          void none;
        }
      });
    };

    expect(typeof check).toBe('function');
  });

  it('a form dialog\'s attempts are looped over: its submits, and with `guardClose` its requests to close', async () => {
    const { dialogs } = await mount();
    const kinds: string[] = [];
    const handle = dialogs.formAttempts({
      title: 'New board',
      content: <TextField name="name" label="Name" defaultValue="Audit" />,
      guardClose: true,
    });

    void (async () => {
      for await (const attempt of handle) {
        kinds.push(attempt.kind);

        if (attempt.kind === 'close') {
          attempt.reject();
        } else {
          attempt.accept();
        }
      }
    })();

    await openDialog();
    await click('Cancel');
    await vi.waitFor(() => expect(kinds).toEqual(['close']));
    expect(handle.pending).toBe(true);

    await click('OK');
    expect(await handle).toMatchObject({ canceled: false, action: 'confirm' });
    expect(kinds).toEqual(['close', 'submit']);
  });

  it('a scope\'s dialogs take React content too', async () => {
    const { dialogs } = await mount();

    using scope = dialogs.scope();
    const handle = scope.info({ content: <Counter /> });

    await openDialog();
    await vi.waitFor(() => expect(counter()?.textContent).toBe('Acme 0'));
    await click('OK');
    await handle;
  });

  it('a toast with React content, replaced by its result', async () => {
    const { toasts } = await mount();
    const toast = toasts.loading({ message: <Counter />, actions: [{ label: <b>Undo</b> }] });

    await vi.waitFor(() => expect(counter()?.textContent).toBe('Acme 0'));
    expect(inAppRoot(document.querySelector('.toasts-container')!)).toBe(true);
    expect(toastTexts()[0]).toContain('Undo');

    toast.set({ type: 'success', message: 'Saved' });
    await vi.waitFor(() => expect(toastTexts().join()).toContain('Saved'));
    await vi.waitFor(() => expect(counter()).toBeNull(), { timeout: 3000 });

    toasts.info('Plain');
    await vi.waitFor(() => expect(toastTexts().join()).toContain('Plain'));
  });

  it('unmounting the AppRoot aborts an open dialog and removes the toasts', async () => {
    const { dialogs, toasts } = await mount();
    const handle = dialogs.confirm({ content: <Counter /> });

    toasts.info('Still here');
    await openDialog();
    root!.unmount();
    root = null;

    expect(await handle).toEqual({ canceled: true, aborted: true });
    expect(document.querySelector('.toasts-container')).toBeNull();
  });

  it('a question with Don\'t ask again says whether the user checked it', async () => {
    const { dialogs } = await mount();
    const handle = dialogs.confirm({ content: 'Move to the trash?', dontAskAgain: true });

    await openDialog();
    clickFooterCheckbox();
    await click('OK');

    expect(await handle).toMatchObject({ canceled: false, action: 'confirm', dontAskAgain: true });
  });

  it('a component knows whether it is in the content of a form dialog', async () => {
    const { dialogs } = await mount();
    const Probe = () => <p className="probe">{String(useInFormDialog())}</p>;

    const content = <Probe />;

    for (
      const [open, expected] of [
        [() => dialogs.form({ content }), 'true'],
        [() => dialogs.info({ content }), 'false'],
      ] as const
    ) {
      const handle = open();

      await vi.waitFor(() => expect(document.querySelector('.probe')?.textContent).toBe(expected));
      handle.abort();
      await vi.waitFor(() => expect(document.querySelector('.probe')).toBeNull(), { timeout: 3000 });
    }
  });

  it('a DialogForm\'s invalid field gets the focus, also when React renders its error some frames later', async () => {
    const { dialogs } = await mount();
    const handle = dialogs.form({ title: 'New board', content: <LateErrorForm /> });

    await openDialog();
    await vi.waitFor(() => expect(form()!.noValidate).toBe(true));
    await click('OK');
    await vi.waitFor(() => expect(document.querySelector('.late')!.matches(':focus-within')).toBe(true));
    expect(handle.pending).toBe(true);
  });

  it('a DialogForm confirms its dialog: invalid, a failed save, saved', async () => {
    const { dialogs } = await mount();
    const saved: string[] = [];

    const handle = dialogs.form({
      title: 'New board',
      content: (
        <NameForm
          save={async (name) => {
            saved.push(name);

            return name === 'taken' ? { ok: false, error: 'The name is taken.' } : { ok: true };
          }}
        />
      ),
    });

    await openDialog();

    const field = await vi.waitFor(() => {
      const found = document.querySelector<TextFieldElement>('.name');

      expect(found).not.toBeNull();

      return found!;
    });

    // The form validates itself: the dialog's form does not.
    await vi.waitFor(() => expect(form()!.noValidate).toBe(true));

    // Not valid: open, no note, the form's own error, the focus on the field.
    field.blur();
    await click('OK');
    await vi.waitFor(() => expect(field.error).toBe('A name, please.'));
    await vi.waitFor(() => expect(field.matches(':focus-within')).toBe(true));
    expect(noteText()).toBe('');
    expect(saved).toEqual([]);
    expect(handle.pending).toBe(true);

    const type = async (text: string): Promise<void> => {
      const input = field.shadowRoot!.querySelector('input')!;

      input.value = text;
      input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
      await vi.waitFor(() => expect(field.value).toBe(text));
    };

    // A failed save: its message as the dialog's note.
    await type('taken');
    await click('OK');
    await vi.waitFor(() => expect(noteText()).toBe('The name is taken.'));
    expect(handle.pending).toBe(true);

    // Changes: a request to close asks first.
    await click('Cancel');
    await click('Keep editing');
    expect(handle.pending).toBe(true);

    await type('free');
    await click('OK');

    const answer = await handle;

    expect(answer.canceled).toBe(false);
    expect(saved).toEqual(['taken', 'free']);
    await closed();
  });

  it('a DialogForm without changes closes at once; with changes, after "Discard"', async () => {
    const { dialogs } = await mount();
    const save = async (): Promise<DialogFormResult> => ({ ok: true });

    const clean = dialogs.form({ content: <NameForm save={save} /> });

    await openDialog();
    await vi.waitFor(() => expect(form()!.noValidate).toBe(true));
    await click('Cancel');
    expect(await clean).toEqual({ canceled: true, aborted: false });
    await closed();

    const changed = dialogs.form({ content: <NameForm save={save} /> });

    await openDialog();
    await vi.waitFor(() => expect(form()!.noValidate).toBe(true));

    const input = document.querySelector<HTMLElement>('.name')!.shadowRoot!.querySelector('input')!;

    input.value = 'x';
    input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
    await vi.waitFor(() => expect(document.querySelector<TextFieldElement>('.name')!.value).toBe('x'));
    await click('Cancel');
    await click('Discard');
    expect(await changed).toEqual({ canceled: true, aborted: false });
  });

  it('a DialogForm in a dialog with `process` throws: one of the two saves', async () => {
    const errors: unknown[] = [];
    const { dialogs } = await mount((error) => errors.push(error));

    void dialogs.form({
      content: <DialogForm confirm={() => ({ ok: true })} />,
      process: () => {},
    });

    await vi.waitFor(() => expect(String(errors[0])).toContain('has no process'));
  });

  it('a DialogForm outside a form dialog throws', () => {
    const host = document.createElement('div');
    const errors: unknown[] = [];

    root = createRoot(host, { onUncaughtError: (error) => errors.push(error) });
    root.render(<DialogForm confirm={() => ({ ok: true })} />);

    return vi.waitFor(() => expect(String(errors[0])).toContain('<DialogForm> is only for the content'));
  });
});

// The texts of the inner `AppRoot`.
const german: I18nAdapter = {
  currentLocale: () => 'de-DE',
  translate: (_namespace, key) =>
    ({ toastDismiss: 'Schließen', toastInfo: 'Hinweis', dialogButtonOk: 'Gut' })[key] ?? null,
};

const darkCard = createTheme({ fieldBackgroundColor: 'rgb(1, 2, 3)' });

type NestedProps = {
  outer: Partial<Controllers>;
  inner: Partial<Controllers>;
  withInner: boolean;
};

// An app's `AppRoot` with a micro-app's `AppRoot` inside it, with texts and a theme of its own.
function Nested({ outer, inner, withInner }: NestedProps) {
  return (
    <AppRoot>
      <Grab into={outer} />
      {withInner && (
        <AppRoot i18n={german} theme={darkCard}>
          <Grab into={inner} />
        </AppRoot>
      )}
    </AppRoot>
  );
}

async function mountNested(): Promise<{ outer: Controllers; inner: Controllers; dropInner(): void }> {
  const outer: Partial<Controllers> = {};
  const inner: Partial<Controllers> = {};
  const host = document.createElement('div');

  document.body.append(host);
  root = createRoot(host);
  root.render(<Nested outer={outer} inner={inner} withInner />);
  await vi.waitFor(() => expect(inner.dialogs).toBeDefined());

  return {
    outer: outer as Controllers,
    inner: inner as Controllers,
    dropInner: () => root!.render(<Nested outer={outer} inner={inner} withInner={false} />),
  };
}

const toastHosts = () => [...document.querySelectorAll<HTMLElement>('.toasts-container [data-id]')];

// The card's ground: the toast's host.
const cardColor = (toast: HTMLElement) => getComputedStyle(toast).backgroundColor;

describe('the dialogs and toasts of nested AppRoots', () => {
  it('a dialog belongs to the nearest AppRoot: mounted in it, with its texts', async () => {
    const { inner } = await mountNested();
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
    const { outer, inner } = await mountNested();

    outer.toasts.info('Outer');
    inner.toasts.info('Inner');
    await vi.waitFor(() => expect(toastHosts()).toHaveLength(2));

    expect(document.querySelectorAll('.toasts-container')).toHaveLength(1);

    const [outerToast, innerToast] = toastHosts();

    expect(outerToast!.getAttribute('dismiss-label')).toBe('Dismiss notification');
    expect(innerToast!.getAttribute('dismiss-label')).toBe('Schließen');
    expect(innerToast!.textContent).toContain('Hinweis');
    await vi.waitFor(() => expect(cardColor(innerToast!)).toBe('rgb(1, 2, 3)'));
    expect(cardColor(outerToast!)).not.toBe('rgb(1, 2, 3)');
  });

  it('an inner AppRoot that goes takes its toasts and aborts its dialogs; the stack stays', async () => {
    const { outer, inner, dropInner } = await mountNested();
    const handle = inner.dialogs.confirm({ content: 'Weiter?' });

    outer.toasts.info({ message: 'Outer', duration: Infinity });
    inner.toasts.info({ message: 'Inner', duration: Infinity });
    await openDialog();
    dropInner();

    expect(await handle).toEqual({ canceled: true, aborted: true });
    await vi.waitFor(() => expect(toastTexts()).toEqual([expect.stringContaining('Outer')]), { timeout: 3000 });
  });
});
