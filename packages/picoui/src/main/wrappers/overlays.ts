import { createDialogsController } from '../components/dialogs/controller/controller.js';
import type { ProviderHandle } from '../components/shared/ui-context.js';
import { createToastStack } from '../components/toasts/controller.js';
import { dismissProvider, toastProvider } from '../components/toasts/spec.js';
import type { DialogsController as ElementDialogsController, FormAttempt, FormCloseAttempt } from '../index.js';
import type {
  DialogFormConfirm,
  DialogFormResult,
  DialogsControllerOf,
  ToastSpecOf,
  ToastsControllerOf,
} from './api/index.js';
import type { ContentPortals, PortalGroup } from './content-portals.js';
import { createContentPortals } from './content-portals.js';

export type { DialogFormBox, Overlays, OverlaysConfig };
export { createOverlays };

type ToastStack = ReturnType<typeof createToastStack>;

// The one stack of the page's toasts, of every `AppRoot`: the outermost one's, mounted in it. Made with the first
// toast (it builds its stack when made, and a render React drops must leave nothing behind), and again after
// `destroy()` (an effect that runs twice in development).
type SharedToasts = {
  stack(): ToastStack;
  current(): ToastStack | undefined;
  destroy(): void;
};

// The dialogs and the toasts of a framework's `AppRoot`, with content `C`, which the framework renders: its own
// dialogs controller, mounted in it, and its toasts in the page's one stack. Both have the `AppRoot`'s theme and
// texts.
type Overlays<C> = {
  dialogs: DialogsControllerOf<C>;
  toasts: ToastsControllerOf<C>;
  // The stack its toasts are in, for the `AppRoot`s inside it.
  sharedToasts: SharedToasts;
  // The content of its dialogs and toasts on screen, which the `AppRoot` renders.
  portals: ContentPortals<C>;
  // The `AppRoot` goes: its open dialogs are aborted (their callers get an answer), its toasts go; the outermost one
  // removes the stack.
  dispose(): void;
};

type OverlaysConfig<C> = {
  // Where its dialogs are mounted (and the toasts' stack of the outermost `AppRoot`): the `AppRoot`'s element.
  mountTarget: () => ParentNode | null;
  // The `AppRoot`'s provider: its toasts have its theme and texts, wherever the stack is; none: those of the place the
  // stack is in.
  provider: ProviderHandle | undefined;
  // The stack of the `AppRoot` around it; none: the outermost makes it.
  sharedToasts: SharedToasts | null;
  // The content of a form dialog with its form's box around it (a context), for the `DialogForm` inside.
  withForm: (content: C, box: DialogFormBox) => C;
};

// What the `DialogForm` in a form dialog's content tells its dialog: read when the user confirms or closes, so
// nothing renders again when it changes.
type DialogFormBox = {
  confirm: DialogFormConfirm | undefined;
  dirty: (() => boolean) | undefined;
  // A `DialogForm` is there: from now on the dialog asks it.
  registered(): void;
};

type Config = Readonly<Record<string, unknown>>;

// The places of a dialog that take content.
const dialogPlaces = ['title', 'subtitle', 'headerActions', 'icon', 'intro', 'content', 'outro', 'details'] as const;

const dialogMethodNames = [
  'info',
  'success',
  'warn',
  'error',
  'confirm',
  'decide',
  'form',
  'formAttempts',
  'prompt',
] as const;

const toastTypes = ['info', 'success', 'warn', 'error', 'loading'] as const;

// How many frames a `DialogForm` has to render its errors, for the focus on the first invalid field.
const MOST_ERROR_FRAMES = 10;

// The dialogs controller is made with the first dialog, and again after `dispose()`.
function createOverlays<C>({ mountTarget, provider, sharedToasts, withForm }: OverlaysConfig<C>): Overlays<C> {
  const portals = createContentPortals<C>();
  const toasts = sharedToasts ?? createSharedToasts(mountTarget);
  let dialogs: ElementDialogsController | undefined;

  const dialogsOf = (): ElementDialogsController => (dialogs ??= createDialogsController({ mountTarget }));

  return {
    portals,
    sharedToasts: toasts,
    dialogs: {
      ...dialogMethods(portals, dialogsOf, withForm),
      scope: (signal) => {
        const scope = dialogsOf().scope(signal);

        return {
          ...dialogMethods(portals, () => scope, withForm),
          dispose: () => scope.dispose(),
          [Symbol.dispose]: () => scope.dispose(),
        };
      },
      abortAll: () => dialogs?.abortAll(),
    },
    toasts: toastMethods(portals, provider, toasts),
    dispose() {
      dialogs?.abortAll();
      dialogs = undefined;

      if (sharedToasts === null) {
        toasts.destroy();
      } else if (provider !== undefined) {
        toasts.current()?.[dismissProvider](provider);
      }

      portals.clear();
    },
  };
}

function createSharedToasts(mountTarget: () => ParentNode | null): SharedToasts {
  let stack: ToastStack | undefined;

  return {
    stack: () => (stack ??= createToastStack({}, mountTarget)),
    current: () => stack,
    destroy() {
      stack?.destroy();
      stack = undefined;
    },
  };
}

// The methods that open a dialog, of a controller or a scope: the framework's content becomes a container each, also
// that of the handle's `update()`.
function dialogMethods<C>(
  portals: ContentPortals<C>,
  target: () => Pick<ElementDialogsController, (typeof dialogMethodNames)[number] | 'progress'>,
  withForm: OverlaysConfig<C>['withForm'],
): Pick<DialogsControllerOf<C>, (typeof dialogMethodNames)[number] | 'progress'> {
  const open = (method: (typeof dialogMethodNames)[number]) => (config: Config) => {
    const group = portals.group('div');
    // Only the content of `form()` may have a `DialogForm`.
    const form = method === 'form' ? createDialogFormLink(withForm) : undefined;
    const elementConfig = dialogConfigOf<Config, C>(group, config, form?.wrap);
    let handle: DialogHandleLike;

    if (form !== undefined && config.process === undefined) {
      // A `DialogForm` answers its dialog's attempts: the element's dialog is one of attempts, which nobody else loops
      // over. Without a `DialogForm` nobody does, and it closes with the first valid submit.
      form.takeOver(elementConfig);

      const attempts = target().formAttempts(elementConfig) as unknown as FormHandleLike;

      form.serve(attempts, elementConfig);
      handle = attempts;
    } else {
      handle = (target()[method] as (config: Config) => DialogHandleLike)(elementConfig);
    }

    // A dialog never rejects.
    void handle.then(() => group.release());

    return {
      get pending() {
        return handle.pending;
      },
      abort: () => handle.abort(),
      update: (patch: Config) => handle.update(dialogConfigOf(group, patch, form?.wrap)),
      then: handle.then.bind(handle),
      ...(method === 'formAttempts'
        ? { [Symbol.asyncIterator]: () => (handle as FormHandleLike)[Symbol.asyncIterator]() }
        : {}),
    };
  };

  const methods = Object.fromEntries(dialogMethodNames.map((method) => [method, open(method)]));

  return {
    ...(methods as Pick<DialogsControllerOf<C>, (typeof dialogMethodNames)[number]>),
    progress: (config) => {
      const group = portals.group('div');
      const handle = target().progress(dialogConfigOf(group, config));

      const dispose = (): void => {
        handle.dispose();
        group.release();
      };

      return {
        get signal() {
          return handle.signal;
        },
        update: (patch) => handle.update(dialogConfigOf(group, patch)),
        dispose,
        [Symbol.dispose]: dispose,
      };
    },
  };
}

type DialogHandleLike = PromiseLike<unknown> & { pending: boolean; abort(): void; update(patch: Config): void };

type FormHandleLike = DialogHandleLike & AsyncIterable<FormAttempt<string> | FormCloseAttempt>;

// A form dialog and the `DialogForm` its content may have.
type DialogFormLink<C> = {
  // The content, with the form's context around it.
  wrap(content: C): C;
  // Makes two options of the dialog's config follow the `DialogForm`; the controller reads them where it uses them.
  takeOver(elementConfig: Config): void;
  // With a `DialogForm`, the dialog's submits and requests to close are answered here.
  serve(handle: FormHandleLike, elementConfig: Config): void;
};

function createDialogFormLink<C>(withForm: OverlaysConfig<C>['withForm']): DialogFormLink<C> {
  let serving = false;

  // Until the dialog serves its form (see `serve`). A dialog with `process` never does: it does the work itself.
  let start = (): void => {
    throw new Error('<DialogForm> confirms its dialog itself: its dialog (dialogs.form()) has no process.');
  };

  const box: DialogFormBox = {
    confirm: undefined,
    dirty: undefined,
    registered: () => start(),
  };

  // The form of the dialog: the one around the content's container.
  const formOf = (elementConfig: Config): HTMLFormElement | null =>
    elementConfig.content instanceof HTMLElement ? elementConfig.content.closest('form') : null;

  const answer = async (attempt: FormAttempt<string>, elementConfig: Config): Promise<void> => {
    const confirm = box.confirm;

    if (confirm === undefined) {
      attempt.accept();

      return;
    }

    let result: DialogFormResult;

    try {
      result = await confirm();
    } catch (error) {
      // A broken confirmation: the dialog stays, and the error is the developer's.
      attempt.reject();
      reportError(error);

      return;
    }

    if (result.ok) {
      attempt.accept();
    } else if (result.error !== undefined) {
      attempt.reject(result.error);
    } else {
      attempt.reject();
      focusFirstInvalid(formOf(elementConfig));
    }
  };

  return {
    wrap: (content) => withForm(content, box),
    takeOver(elementConfig) {
      let nativeValidation = elementConfig.nativeValidation;
      let guardClose = elementConfig.guardClose;

      Object.defineProperties(elementConfig, {
        // The form validates itself.
        nativeValidation: {
          enumerable: true,
          get: () => (box.confirm === undefined ? nativeValidation : false),
          set: (value: unknown) => {
            nativeValidation = value;
          },
        },
        // A request to close comes here, for the form's `dirty`. A form without one leaves it to the dialog (its
        // `confirmDiscard`).
        guardClose: {
          enumerable: true,
          get: () => (serving && box.dirty !== undefined ? true : guardClose),
          set: (value: unknown) => {
            guardClose = value;
          },
        },
      });
    },
    serve(handle, elementConfig) {
      start = () => {
        if (serving || !handle.pending) {
          return;
        }

        serving = true;
        // The dialog's form gets `novalidate`; not inside the framework's render.
        queueMicrotask(() => handle.update({}));

        void (async () => {
          for await (const attempt of handle) {
            if (attempt.kind === 'submit') {
              await answer(attempt, elementConfig);
            } else if (box.dirty?.() === true && !(await attempt.askDiscard())) {
              attempt.reject();
            } else {
              attempt.accept();
            }
          }
        })();
      };
    },
  };
}

// The focus on the first invalid field of the form, once the form has rendered its errors: that may be some frames
// later, so each of the next `frames` is tried. (A fieldset is invalid with its fields: not the fieldset.)
function focusFirstInvalid(form: HTMLFormElement | null, frames = MOST_ERROR_FRAMES): void {
  requestAnimationFrame(() => {
    const invalid = [...(form?.elements ?? [])].find(
      (element) => !(element instanceof HTMLFieldSetElement) && element.matches(':invalid'),
    );

    if (invalid instanceof HTMLElement) {
      invalid.focus();
    } else if (form?.isConnected === true && frames > 1) {
      focusFirstInvalid(form, frames - 1);
    }
  });
}

// A dialog's config or patch with a container in each place that has the framework's content, which `wrap` may wrap.
function dialogConfigOf<T, C>(group: PortalGroup<C>, config: object, wrap?: (content: C) => C): T {
  const result: Record<string, unknown> = { ...config };

  for (const place of dialogPlaces) {
    if (place in result) {
      const given = result[place];

      // The icon's `true` and `false` are the element's: the built-in icon, none.
      result[place] = place === 'icon' && typeof given === 'boolean' ? given : contentOf(group, place, given, wrap);
    }
  }

  return result as T;
}

// The toasts of one `AppRoot`, in the shared stack: each names the `AppRoot`'s provider.
function toastMethods<C>(
  portals: ContentPortals<C>,
  provider: ProviderHandle | undefined,
  toasts: SharedToasts,
): ToastsControllerOf<C> {
  // A text alone is the message: an object, so it can name the provider.
  const specOf = <T>(group: PortalGroup<C>, spec: ToastSpecOf<C>): T =>
    ({
      ...toastSpecOf<object, C>(group, typeof spec === 'string' ? ({ message: spec } as ToastSpecOf<C>) : spec),
      [toastProvider]: provider,
    }) as T;

  const show = (type: (typeof toastTypes)[number]) => (spec: ToastSpecOf<C>) => {
    const group = portals.group('span');
    const handle = toasts.stack()[type](specOf(group, spec));

    return {
      dismiss: () => {
        handle.dismiss();
        group.release();
      },
      set: (descriptor: ToastSpecOf<C>) => handle.set(specOf(group, descriptor)),
    };
  };

  return {
    ...(Object.fromEntries(toastTypes.map((type) => [type, show(type)])) as unknown as Pick<
      ToastsControllerOf<C>,
      (typeof toastTypes)[number]
    >),
    promise: (promise, messages) => {
      // One toast, so one group: its content is made when it shows, not before (the loading toast has the places).
      const group = portals.group('span');
      const { success, error } = messages;

      return toasts.stack().promise(promise, {
        loading: specOf(group, messages.loading),
        success: (value) => specOf(group, typeof success === 'function' ? success(value) : success),
        error: (reason) => specOf(group, typeof error === 'function' ? error(reason) : error),
      });
    },
    // The page's one stack: every `AppRoot`'s toasts.
    dismissAll: () => toasts.current()?.dismissAll(),
    // The stack stays in the outermost `AppRoot`.
    configure: (config) => toasts.stack().configure(config),
  };
}

// A toast's options with a container in each place that has the framework's content; the places of the toast before that
// are no longer used go.
function toastSpecOf<T, C>(group: PortalGroup<C>, spec: ToastSpecOf<C>): T {
  if (typeof spec === 'string') {
    group.keep(new Set());

    return spec as T;
  }

  const used = new Set<string>();

  const place = (name: string, content: unknown): Node | string => {
    const result = contentOf(group, name, content) ?? '';

    if (typeof result !== 'string') {
      used.add(name);
    }

    return result;
  };

  const result = {
    ...spec,
    // `false`: none, as the element's.
    ...('title' in spec && spec.title !== undefined
      ? { title: spec.title === false ? false : place('title', spec.title) }
      : {}),
    ...('icon' in spec && spec.icon !== undefined
      ? { icon: spec.icon === false ? false : place('icon', spec.icon) }
      : {}),
    message: place('message', spec.message),
    ...(spec.actions === undefined
      ? {}
      : {
        actions: spec.actions.map((action, index) => ({ ...action, label: place(`action-${index}`, action.label) })),
      }),
  };

  group.keep(used);

  return result as T;
}

// What the element gets for a place's content: a text or a node as it is (a number as its text), nothing for what a
// framework renders as nothing, else the place's container, whose content `wrap` may wrap.
function contentOf<C>(
  group: PortalGroup<C>,
  name: string,
  content: unknown,
  wrap: (content: C) => C = (each) => each,
): Node | string | null | undefined {
  if (content === undefined || content === null || typeof content === 'string' || content instanceof Node) {
    return content;
  }

  if (typeof content === 'boolean') {
    return null;
  }

  if (typeof content === 'number' || typeof content === 'bigint') {
    return String(content);
  }

  return group.place(name, wrap(content as C));
}
