import type {
  DialogsControllerConfig,
  DialogsController as ElementDialogsController,
  ToastsController as ElementToastsController,
  FormAttempt,
  FormCloseAttempt,
} from '../index.js';
import { createDialogsController, createToastsController } from '../index.js';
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

// The dialogs and the toasts of a framework's `AppRoot`: the elements' controllers, mounted in it, with content `C`,
// which the framework renders.
type Overlays<C> = {
  dialogs: DialogsControllerOf<C>;
  toasts: ToastsControllerOf<C>;
  // The content of the dialogs and toasts on screen, which the `AppRoot` renders.
  portals: ContentPortals<C>;
  // The `AppRoot` goes: open dialogs are aborted (their callers get an answer), the toasts' stack is removed.
  dispose(): void;
};

type OverlaysConfig<C> = {
  // Where the dialogs and toasts are mounted: the `AppRoot`'s element.
  mountTarget: () => ParentNode | null;
  // The app's config of the dialogs, as it is now.
  dialogsConfig: () => Omit<DialogsControllerConfig, 'mountTarget'> | undefined;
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
const DIALOG_PLACES = ['title', 'subtitle', 'headerActions', 'icon', 'intro', 'content', 'outro', 'details'] as const;

const DIALOG_METHODS = ['info', 'success', 'warn', 'error', 'confirm', 'decide', 'form', 'prompt'] as const;

const TOAST_TYPES = ['info', 'success', 'warn', 'error', 'loading'] as const;

// How many frames a `DialogForm` has to render its errors, for the focus on the first invalid field.
const MOST_ERROR_FRAMES = 10;

// The elements' controllers are made with the first dialog or toast (the toasts' builds its stack when made, and a
// render React drops must leave nothing behind), and again after `dispose()` (an effect that runs twice in
// development).
function createOverlays<C>({ mountTarget, dialogsConfig, withForm }: OverlaysConfig<C>): Overlays<C> {
  const portals = createContentPortals<C>();
  let dialogs: ElementDialogsController | undefined;
  let toasts: ElementToastsController | undefined;

  // The controller reads its config where it uses it: so it is the `AppRoot`'s of the last render.
  const liveConfig: DialogsControllerConfig = {
    mountTarget,
    get icons() {
      return dialogsConfig()?.icons;
    },
    get nativeValidation() {
      return dialogsConfig()?.nativeValidation;
    },
    get disableInvalidConfirm() {
      return dialogsConfig()?.disableInvalidConfirm;
    },
    get optOutStore() {
      return dialogsConfig()?.optOutStore;
    },
  };

  const dialogsOf = (): ElementDialogsController => (dialogs ??= createDialogsController(liveConfig));
  const toastsOf = (): ElementToastsController => (toasts ??= createToastsController({ mountTarget }));

  return {
    portals,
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
      optIn: (key) => dialogsOf().optIn(key),
    },
    toasts: toastMethods(portals, mountTarget, toastsOf, () => toasts),
    dispose() {
      dialogs?.abortAll();
      toasts?.destroy();
      dialogs = undefined;
      toasts = undefined;
      portals.clear();
    },
  };
}

// The methods that open a dialog, of a controller or a scope: the framework's content becomes a container each, also
// that of the handle's `update()`.
function dialogMethods<C>(
  portals: ContentPortals<C>,
  target: () => Pick<ElementDialogsController, (typeof DIALOG_METHODS)[number] | 'progress'>,
  withForm: OverlaysConfig<C>['withForm'],
): Pick<DialogsControllerOf<C>, (typeof DIALOG_METHODS)[number] | 'progress'> {
  const open = (method: (typeof DIALOG_METHODS)[number]) => (config: Config) => {
    const group = portals.group('div');
    const form = method === 'form' ? createDialogFormLink(withForm) : undefined;
    const elementConfig = dialogConfigOf<Config, C>(group, config, form?.wrap);

    form?.takeOver(elementConfig);

    const handle = (target()[method] as (config: Config) => DialogHandleLike)(elementConfig);

    form?.serve(handle as FormHandleLike, elementConfig);

    // A dialog never rejects.
    void handle.then(() => group.release());

    return {
      get pending() {
        return handle.pending;
      },
      abort: () => handle.abort(),
      update: (patch: Config) => handle.update(dialogConfigOf(group, patch, form?.wrap)),
      then: handle.then.bind(handle),
      ...(Symbol.asyncIterator in handle
        ? { [Symbol.asyncIterator]: () => (handle as AsyncIterable<unknown>)[Symbol.asyncIterator]() }
        : {}),
    };
  };

  const methods = Object.fromEntries(DIALOG_METHODS.map((method) => [method, open(method)]));

  return {
    ...(methods as Pick<DialogsControllerOf<C>, (typeof DIALOG_METHODS)[number]>),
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
  let start = (): void => {};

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
        // A request to close comes here, for the form's `dirty`.
        guardClose: {
          enumerable: true,
          get: () => (serving ? true : guardClose),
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

  for (const place of DIALOG_PLACES) {
    if (place in result) {
      const given = result[place];

      // The icon's `true` and `false` are the element's: the built-in icon, none.
      result[place] = place === 'icon' && typeof given === 'boolean' ? given : contentOf(group, place, given, wrap);
    }
  }

  return result as T;
}

function toastMethods<C>(
  portals: ContentPortals<C>,
  mountTarget: () => ParentNode | null,
  target: () => ElementToastsController,
  current: () => ElementToastsController | undefined,
): ToastsControllerOf<C> {
  const show = (type: (typeof TOAST_TYPES)[number]) => (spec: ToastSpecOf<C>) => {
    const group = portals.group('span');
    const handle = target()[type](toastSpecOf(group, spec));

    return {
      dismiss: () => {
        handle.dismiss();
        group.release();
      },
      set: (descriptor: ToastSpecOf<C>) => handle.set(toastSpecOf(group, descriptor)),
    };
  };

  return {
    ...(Object.fromEntries(TOAST_TYPES.map((type) => [type, show(type)])) as unknown as Pick<
      ToastsControllerOf<C>,
      (typeof TOAST_TYPES)[number]
    >),
    promise: (promise, messages) => {
      // One toast, so one group: its content is made when it shows, not before (the loading toast has the places).
      const group = portals.group('span');
      const { success, error } = messages;

      return target().promise(promise, {
        loading: toastSpecOf(group, messages.loading),
        success: (value) => toastSpecOf(group, typeof success === 'function' ? success(value) : success),
        error: (reason) => toastSpecOf(group, typeof error === 'function' ? error(reason) : error),
      });
    },
    dismissAll: () => current()?.dismissAll(),
    // The stack stays in the `AppRoot`, unless the app names another place.
    configure: (config) => target().configure({ ...config, mountTarget: config.mountTarget ?? mountTarget }),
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
