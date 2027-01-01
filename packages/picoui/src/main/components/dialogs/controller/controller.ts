// -------------------------------------------------------------------
// The dialogs controller and its scopes: pure orchestration over the presentational
// element (see element.ts). Turns caller config into DialogSpecs for the configured
// adapter, routes button clicks, aborts, and the form retry/interaction flow.
// -------------------------------------------------------------------

import type { OptionalValues } from '../../../api/common/optional-values.js';
import type { DialogContent } from '../../../api/dialogs/content.js';
import type {
  ConfirmDialogResult,
  DialogAborted,
  DialogAnswered,
  DialogConfig,
  DialogDismissed,
  DialogHandle,
  DialogScope,
  DialogsController as DialogsControllerShape,
  DialogType,
  DialogViewConfig,
  FormAskResult,
  FormAttempt,
  FormAttemptsConfig,
  FormAttemptsHandle,
  FormDialogConfig,
  FormDialogResult,
  FormProcessConfig,
  MessageDialogResult,
  ProgressDialogHandle,
  PromptAttempt,
  PromptDialogConfig,
  PromptDialogResult,
  PromptProcessConfig,
} from '../../../api/dialogs/dialog.js';
import { overlayTarget, overlayTargetOf } from '../../shared/ui-context.js';
import { constant } from '../../shared/utils.js';
import { defaultDialogIcon } from '../element/icons.js';
import { mountDialog } from '../element/mount.js';
import { BUTTON_SPINNER_DELAY_MS, SPINNER_DIALOG_DELAY_MS } from '../element/styles.js';
import type { FormChanges } from '../form-changes.js';
import { FormDialogData } from '../form-data.js';
import { createPromptField, PROMPT_FIELD_NAME } from '../prompt-field.js';
import type { DialogSpec } from '../spec.js';
import type { DialogsTextKey } from '../texts.js';
import { dialogText } from '../texts.js';
import type { DialogButtonView, DialogMount, ResolvedNote } from '../view.js';
import { combineSignals, whenSettled } from './async.js';
import { type AnyFormAttempt, createAttemptQueue } from './attempt-queue.js';
import type { ButtonConfig, ButtonTexts } from './buttons.js';
import { builtInButtons, cancelBtn, confirmBtn, confirmBtnDanger, withOwnButtons } from './buttons.js';
import { type Ask, type AskConfig, createFormFlow, type FormFlow } from './form-flow.js';

export type { DialogsMountConfig };
export { createDialogsController, DialogsController };

// Where a controller's dialogs are mounted (internal: a framework's `AppRoot`, the data table): read each time a
// scope's first dialog opens; nothing, the page's provider, else the body.
type DialogsMountConfig = {
  mountTarget?: () => ParentNode | null | undefined;
};

// What a host of reactive controllers has (Lit's `ReactiveControllerHost`): the controller follows its life.
type ControllerHost = Element & {
  addController(controller: { hostDisconnected?(): void }): void;
};

function isControllerHost(host: Element): host is ControllerHost {
  return typeof (host as Partial<ControllerHost>).addController === 'function';
}

// -------------------------------------------------------------------
// # Controller
// -------------------------------------------------------------------

function createDialogsController(config: DialogsMountConfig = {}): DialogsControllerShape {
  // Every live scope, so `abortAll()` can reach them. A scope takes itself out on dispose,
  // which is the common path — the set is normally empty.
  const scopes = new Set<DialogScope>();

  const openScope = (signal?: AbortSignal): DialogScope => {
    const scope: DialogScope = createDialogScope(config, signal, () => scopes.delete(scope));
    scopes.add(scope);
    return scope;
  };

  // Direct (non-scoped) calls open a throwaway scope and dispose it once the dialog
  // settles. The handle is returned as-is — `.then()` would give back a bare promise and
  // drop `update`, `abort` and (for a form's attempts) the async iterator.
  const oneShot = <H extends PromiseLike<unknown>>(run: (scope: DialogScope) => H): H => {
    const scope = openScope();
    const dispose = (): void => scope.dispose();
    let handle: H;

    try {
      handle = run(scope);
    } catch (error) {
      // A config the dialog refuses (a `RangeError`): no scope stays behind, which would show its spinner.
      dispose();
      throw error;
    }

    void Promise.resolve(handle).then(dispose, dispose);
    return handle;
  };

  return {
    scope: openScope,
    abortAll: () => {
      // Copy first: disposing a scope removes it from the set as we iterate.
      for (const scope of [...scopes]) {
        scope.dispose();
      }
    },
    info: (c) => oneShot((s) => s.info(c)),
    success: (c) => oneShot((s) => s.success(c)),
    warn: (c) => oneShot((s) => s.warn(c)),
    error: (c) => oneShot((s) => s.error(c)),
    confirm: (c) => oneShot((s) => s.confirm(c)),
    decide: (c) => oneShot((s) => s.decide(c)),
    form: (c) => oneShot((s) => s.form(c)),
    formAttempts: (c) => oneShot((s) => s.formAttempts(c)),
    prompt: (c) => oneShot((s) => s.prompt(c)),
    progress: (c) => {
      const scope = openScope();
      const handle = scope.progress(c);
      const dispose = (): void => {
        handle.dispose();
        scope.dispose();
      };
      return { signal: handle.signal, update: handle.update, dispose, [Symbol.dispose]: dispose };
    },
  };
}

// The public controller: the methods of the one above, mounted in the provider its host is in.
class DialogsController implements DialogsControllerShape {
  constructor(host?: Element) {
    Object.assign(this, createDialogsController({ mountTarget: () => overlayTargetOf(host) }));

    if (host !== undefined && isControllerHost(host)) {
      host.addController({ hostDisconnected: () => this.abortAll() });
    }
  }
}

// The methods, which the constructor gives each controller.
interface DialogsController extends DialogsControllerShape {}

// -------------------------------------------------------------------
// # Scope
// -------------------------------------------------------------------

// Any result this code builds, for every kind of dialog; each method narrows its handle to
// the precise result type of its kind.
type AnyDialogResult =
  | (DialogAnswered<string, unknown> & { dontAskAgain?: boolean })
  | DialogDismissed
  | DialogAborted;

// A dialog's config as the controller reads it: `buttons` by any key (the types of the
// methods check the keys).
type AnyDialogConfig = Omit<DialogConfig, 'buttons'> & {
  buttons?: ButtonTexts;
  /** See ConfirmDialogConfig.critical. */
  critical?: boolean;
  /** See ProgressDialogConfig. */
  value?: number;
  status?: string;
  cancelable?: boolean;
  /** See DialogDontAskAgainConfig.dontAskAgain. */
  dontAskAgain?: boolean;
  /** See DecideDialogConfig.answerRequired. */
  answerRequired?: boolean;
};

interface OpenDialogSpec {
  dialogType: DialogType;
  /** See ConfirmDialogConfig.critical; `false` for the message dialogs. */
  critical: boolean;
  config: AnyDialogConfig;
  buttons: ButtonConfig[];
  allowsForm: boolean;
  /** Whether the dialog has the "Don't ask again" checkbox (not critical, no form, no progress). */
  dontAskAgain: boolean;
  /** Whether the user must answer (DecideDialogConfig.answerRequired): no Cancel, no close button, no Escape. */
  answerRequired: boolean;
  /** The default title's key, where it is not the dialog type's (a prompt). */
  titleKey?: DialogsTextKey;
}

// How a dialog is answered: a message, confirm or decide dialog resolves its result, a
// form dialog goes through its flow (`onRestart`: its form was reset for the next record).
type DialogAnswer =
  | { resolve: (result: AnyDialogResult) => void }
  | { formFlow: FormFlow; onRestart: () => void };

// What a form dialog's `process` is, whatever it returns.
type AnyProcess = (attempt: FormAttempt<string>) => unknown;

// The note of a failed `process`: a text, or a function that makes it from the error.
type ErrorText = FormProcessConfig['errorText'];

const dismissed: DialogDismissed = constant({ canceled: true, aborted: false });
const aborted: DialogAborted = constant({ canceled: true, aborted: true });

const defaultTitles = {
  info: 'dialogTitleInfo',
  success: 'dialogTitleSuccess',
  warn: 'dialogTitleWarn',
  error: 'dialogTitleError',
  confirm: 'dialogTitleConfirm',
  decide: 'dialogTitleDecide',
  form: 'dialogTitleForm',
  progress: 'dialogTitleProgress',
} as const satisfies Record<DialogType, DialogsTextKey>;

function noop(): void {}

// The answer of a button outside a form's flow: its action, or canceled by Cancel.
function answerOf(button: ButtonConfig): DialogAnswered<string> | DialogDismissed {
  const action = button.action ?? button.role;
  return action === null || action === 'cancel'
    ? dismissed
    : { canceled: false, action, data: undefined };
}

// A form dialog's config as the controller reads it: the options of `form` and of `formAttempts`.
type AnyFormConfig = FormDialogConfig & Pick<FormAttemptsConfig, 'guardClose' | 'createAnother'>;

// The form options of a form dialog's config.
function formConfig(spec: OpenDialogSpec): AnyFormConfig {
  return spec.config as AnyFormConfig;
}

// The short form of a form dialog's loop (FormProcessConfig.process): each submit goes to `process`, and is
// answered for it once it is done: accepted, with what it returned as the answer's result (`onResult`), or
// rejected with the note of its error.
async function processSubmits(
  attempts: AsyncIterable<AnyFormAttempt>,
  process: AnyProcess,
  errorText: ErrorText,
  defaultErrorText: () => string,
  onResult: (result: unknown) => void,
): Promise<void> {
  // The note of a failed save. An error that no function of the app's got is the developer's to see.
  const noteOf = (error: unknown): string => {
    if (typeof errorText !== 'function') {
      reportError(error);
      return errorText ?? defaultErrorText();
    }

    try {
      return errorText(error);
    } catch (broken) {
      reportError(broken);
      return defaultErrorText();
    }
  };

  for await (const attempt of attempts) {
    // Without `guardClose` there are only submits.
    if (attempt.kind !== 'submit') continue;

    // What `process` says itself: a refusal, at once, and other data for the answer, which waits until it is done
    // (the answer has what `process` returns).
    let refused = false;
    let replacement: FormDialogData | undefined;

    const given: FormAttempt<string> = {
      ...attempt,
      accept(data) {
        replacement = data ?? replacement;
      },
      reject(note) {
        refused = true;
        attempt.reject(note);
      },
    };

    try {
      const result = await process(given);

      if (!refused) {
        onResult(result);
        attempt.accept(replacement);
      }
    } catch (error) {
      if (refused) {
        // It refused and failed after that: nothing of it is the user's to see.
        reportError(error);
      } else if (attempt.signal.aborted) {
        // The user asked to close meanwhile, which stopped the save: its error is neither shown nor reported.
        attempt.reject();
      } else {
        attempt.reject(noteOf(error));
      }
    }
  }
}

// Only form-bearing dialogs can turn it off; everything else has no form to validate, so
// the flag is true for them and the renderer never see a difference. The dialog's own
function nativeValidation(spec: OpenDialogSpec): boolean {
  if (!spec.allowsForm) {
    return true;
  }
  return formConfig(spec).nativeValidation !== false;
}

function buttonView(button: ButtonConfig, text: string, onClick: () => void): DialogButtonView {
  return {
    role: button.role ?? 'action',
    action: button.action,
    variant: button.variant,
    danger: button.danger,
    loading: false,
    disabled: false,
    invalid: false,
    text,
    onClick,
  };
}

// The round spinner dialog, the placeholder until the scope's first dialog opens.
function placeholderSpec(getText: (key: DialogsTextKey) => string): DialogSpec {
  return {
    props: {
      dialogType: 'info',
      critical: false,
      surface: 'dialog',
      width: 'default',
      maximizable: false,
      maximized: false,
      loadingLabel: getText('dialogLoading'),
      closable: true,
      progress: null,
      optOut: null,
      onOptOutChange: noop,
      createAnother: null,
      onCreateAnotherChange: noop,
      onValidityChange: noop,
      detailsLabel: getText('dialogLabelDetails'),
      copyLabel: getText('dialogLabelCopy'),
      copiedLabel: getText('dialogLabelCopied'),
      onToggleMaximize: noop,
      styles: null,
      hasForm: false,
      nativeValidation: true,
      buttons: [],
      defaultButtonIndex: null,
      spinnerOnly: true,
      onCancel: noop,
      note: null,
      asking: false,
      onNoteDismiss: noop,
    },
    slots: {
      icon: null,
      title: null,
      subtitle: null,
      headerActions: null,
      intro: null,
      content: null,
      outro: null,
      details: null,
    },
  };
}

// One dialog's way to its result. `cleanup` fires on its settlement, however it comes, so
// the listeners on long-lived signals (the scope's, the config's) go with it; `abort` is
// the handle's own abort(), folded into the same signal the caller's would use.
interface Settlement<R> {
  readonly result: Promise<R>;
  readonly cleanup: AbortSignal;
  readonly abort: AbortController;
  readonly settled: boolean;
  settle(value: R): void;
}

function createSettlement<R>(onSettle?: () => void): Settlement<R> {
  const cleanup = new AbortController();
  const { promise, resolve } = Promise.withResolvers<R>();
  let settled = false;

  return {
    result: promise,
    cleanup: cleanup.signal,
    abort: new AbortController(),
    get settled() {
      return settled;
    },
    settle(value) {
      if (settled) return;
      settled = true;
      cleanup.abort();
      resolve(value);
      onSettle?.();
    },
  };
}

// A plain object, not a Promise with properties attached: `PromiseLike` is all the
// contract asks for, so everything here is checked by the compiler.
function handleOf<R>(
  settlement: Settlement<R>,
  update: (patch: OptionalValues<DialogViewConfig>) => void,
): DialogHandle<R> {
  return {
    get pending() {
      return !settlement.settled;
    },
    abort: () => settlement.abort.abort(),
    update: (patch) => {
      if (!settlement.settled) update(patch);
    },
    then: (onFulfilled, onRejected) => settlement.result.then(onFulfilled, onRejected),
  };
}

// Monotonic, collision-free per-scope id (used as a DOM element id).
let dialogInstanceCounter = 0;

function createDialogScope(
  config: DialogsMountConfig,
  scopeSignal?: AbortSignal,
  onClosed?: () => void,
): DialogScope {
  const dialogId = `internal-dialog-${++dialogInstanceCounter}`;

  // One element for the whole scope: it's reused across every dialog so the modal stays
  // open and the backdrop never drops between dialogs.
  let mount: DialogMount | null = null;

  // Rebuilds the spec of whatever is on screen. Set when a dialog is shown, cleared when
  // it goes away — the renderer reaches it through `requestRender`.
  let currentRefresh: (() => void) | null = null;

  // The dialog on screen, by an identity of its own: only it renders. One the scope has
  // replaced stays quiet (a progress dialog updated after `scope.success(…)` opened).
  let currentDialog: object | null = null;

  // Clears the pending button spinner of whichever button most recently triggered a
  // transition (set on click, cleared on the next open / on dispose).
  let clearPendingSpinner: (() => void) | null = null;

  const ensureMount = (): DialogMount => {
    if (mount) {
      return mount;
    }

    // Where the app says, else in the page's provider (its theme and texts), else in the body.
    const created = mountDialog(dialogId, () => currentRefresh?.(), config.mountTarget?.() ?? overlayTarget());
    mount = created;
    return created;
  };

  // A text in the language of the dialog's provider (the scope's element asks it), else the English one. A change of
  // the language renders the dialog on screen again (the mount asks for it), its content and what is typed stay.
  const getText = (key: DialogsTextKey): string => dialogText(ensureMount().i18n(), key);

  // The scope's own lifetime, aborted by dispose(). It is folded into every dialog's abort
  // signal, so tearing the scope down settles whatever is still on screen as
  // `{ canceled: true, aborted: true }` rather than leaving its caller awaiting a promise
  // that can no longer be answered — there is nothing left to click. It doubles as the
  // removal signal for the scope-level listener below.
  const scopeLifetime = new AbortController();

  // If nothing opens within the delay, show the round spinner dialog as a placeholder.
  // It goes through the renderer like any other dialog, so the element (and its open
  // <dialog>, and so the backdrop) carries straight on into the first real one. Every
  // dialog that opens clears the timer.
  const spinnerTimer = setTimeout(() => {
    ensureMount().show(placeholderSpec(getText));
  }, SPINNER_DIALOG_DELAY_MS);

  // Close whatever is currently on screen and forget it. Used by abort and dispose.
  const teardownCurrent = (): void => {
    clearTimeout(spinnerTimer);
    clearPendingSpinner?.();
    clearPendingSpinner = null;
    currentRefresh = null;
    const current = mount;
    mount = null;
    void current?.close();
  };

  // A scope signal tears down the current dialog even when no call is pending (e.g. it
  // fires during async work *between* two dialogs, while one is still on screen). A
  // pending dialog additionally settles `aborted` via its own combined-signal listener.
  if (scopeSignal && !scopeSignal.aborted) {
    scopeSignal.addEventListener('abort', teardownCurrent, {
      once: true,
      signal: scopeLifetime.signal,
    });
  }

  // `true` -> the built-in icon for this type, `false` -> none, content -> as-is.
  // The built-in icons are DOM nodes, which the renderer puts in place.
  function resolveIcon(dialogType: DialogType, value: DialogContent | boolean): DialogContent {
    if (value === true) return defaultDialogIcon(dialogType) as DialogContent;
    if (value === false) return null;
    return value;
  }

  // The dialog's `icon`; left out, the built-in icon of its type.
  function iconFor(spec: OpenDialogSpec): DialogContent {
    return resolveIcon(spec.dialogType, spec.config.icon ?? true) ?? null;
  }

  // A button's text: `buttons[role or key]` (`update()` may change it), else its own or
  // the default text.
  function buttonText(button: ButtonConfig, texts: ButtonTexts | undefined): string {
    const given = texts?.[button.role ?? button.action ?? ''];
    const text = typeof given === 'string' ? given : given?.text;
    return text || (button.text ?? getText(button.defaultTextKey));
  }

  // Puts a dialog on screen. Returns a function that re-renders it after its config is
  // patched.
  function showDialog(
    spec: OpenDialogSpec,
    settlement: Settlement<unknown>,
    answer: DialogAnswer,
  ): (patch: OptionalValues<DialogViewConfig>) => void {
    clearTimeout(spinnerTimer);

    const cleanupSignal = settlement.cleanup;
    const formFlow = 'formFlow' in answer ? answer.formFlow : null;
    const onRestart = 'formFlow' in answer ? answer.onRestart : noop;

    // An answer says whether "Don't ask again" was checked (Cancel and an abort are no answers).
    const resolve = 'resolve' in answer
      ? (result: AnyDialogResult): void =>
        answer.resolve(result.canceled ? result : { ...result, dontAskAgain: spec.dontAskAgain && optedOut })
      : null;

    const userSignal = combineSignals(
      scopeLifetime.signal,
      scopeSignal,
      spec.config.abortSignal,
      settlement.abort.signal,
    );

    const settleAborted = (): void => {
      teardownCurrent();
      formFlow?.abort();
      resolve?.(aborted);
    };

    if (userSignal?.aborted) {
      settleAborted();
      // Already aborted, so nothing was mounted and there is nothing to re-render.
      return () => {};
    }

    // Reusing the current element (spinner placeholder or the previous dialog): just
    // stop the previous button's pending spinner. The element swaps its view in place.
    clearPendingSpinner?.();
    clearPendingSpinner = null;

    // Set from the moment a validating button is clicked until its handler is done —
    // through native validation, a possibly async `validate()`, and the attempt that
    // follows. A second activation in that window would run validation twice and, on a
    // form dialog being iterated, queue a second attempt.
    //
    // The element also turns the buttons inert while busy, but that cannot be the guard:
    // it follows `loading`, which only becomes true after BUTTON_SPINNER_DELAY_MS, so the
    // first 150ms — where a double click actually lands — would be unprotected. The inert
    // is the affordance; this flag is the rule.
    //
    // Only validating buttons claim it. Cancel, Escape and the close button stay live, so
    // a slow validator or server cannot trap the user in the dialog. (While a submit is with
    // the caller, they abort its signal and wait for its answer: see FormAttempt.signal.)
    let busy = false;

    // The note (see FormAttempt.reject) is view state of this dialog, so it
    // lives here and is rendered from the spec like everything else. The element owns
    // only the box and its collapse; when the user dismisses it, it says so and this
    // drops it — which is what lets the *same* message be raised again afterwards.
    let note: ResolvedNote | null = null;

    // Maximized (see DialogConfig.maximizable): view state of this dialog like the note. A new dialog of the
    // scope starts unmaximized, since this lives per dialog.
    let maximized = false;

    // The opt-out ("Don't ask again") is checked: view state of this dialog like the
    // note, so the element and a custom checkbox render the same.
    let optedOut = false;

    // "Create another" is checked (FormDialogConfig.createAnother): view state of this
    // dialog like the opt-out.
    let createAnother = false;

    // The form's validity by the browser's constraints, as the element reports it (see
    // FormDialogConfig.disableInvalidConfirm).
    let nativeValid = true;
    const disableInvalid = spec.allowsForm
      && formConfig(spec).disableInvalidConfirm === true;

    // A question in the footer (FormAttempt.ask): view state of this dialog like the note.
    // While it is asked, its buttons replace the dialog's own. A newer question cancels the
    // older one, and the dialog settling meanwhile aborts it, so a caller awaiting it is
    // never left hanging.
    let question: {
      note: ResolvedNote;
      title: string | undefined;
      views: DialogButtonView[];
      // The user's cancel: Escape, the close button, a newer question.
      dismiss: () => void;
      // The dialog goes away meanwhile.
      abort: () => void;
      // Escape: the cancel, or the confirm button (AskConfig.escapeConfirms).
      escape: () => void;
    } | null = null;

    // Answered, but still on screen: a dialog of a scope stays until the next one or the
    // scope's end (e.g. a critical confirm while the app deletes). Its buttons, Escape and
    // the close button do nothing any more, so they say so: the buttons are disabled, but
    // the one with the spinner (the answer that is being worked on).
    let answered = false;

    const self = {};
    currentDialog = self;
    const rerender = (): void => {
      if (currentDialog === self) mount?.update(buildSpec());
    };

    const raiseNote = (value: ResolvedNote): void => {
      note = value;
      rerender();
    };

    const dismissNote = (): void => {
      if (!note) return;
      note = null;
      rerender();
    };

    const toggleMaximize = (): void => {
      maximized = !maximized;
      rerender();
    };

    const ask: Ask = <A extends string = never>(askConfig: AskConfig<A>) =>
      new Promise<FormAskResult<A>>((resolveAsk) => {
        question?.dismiss();

        // The answer first, the form back a task later: an answer that closes the dialog
        // (Discard) settles it meanwhile, and then the question stays until it is gone.
        // Rendering the form at once showed it for a moment before the dialog closed.
        const reply = (result: AnyDialogResult): void => {
          if (question !== asked) return;
          question = null;
          resolveAsk(result as FormAskResult<A>);
          setTimeout(() => {
            if (!cleanupSignal.aborted) rerender();
          });
        };

        // The buttons of a confirm dialog, built and ordered the same way.
        const texts = askConfig.buttons as ButtonTexts | undefined;
        const buttons = withOwnButtons([askConfig.critical ? confirmBtnDanger : confirmBtn, cancelBtn], texts);

        const asked = {
          note: { message: askConfig.content, tone: askConfig.critical ? 'error' : 'question' } as const,
          title: askConfig.title,
          dismiss: () => reply(dismissed),
          abort: () => reply(aborted),
          escape: () =>
            reply(
              askConfig.escapeConfirms
                ? { canceled: false, action: 'confirm', data: undefined }
                : dismissed,
            ),
          views: buttons.map((button) => buttonView(button, buttonText(button, texts), () => reply(answerOf(button)))),
        };

        if (cleanupSignal.aborted) {
          resolveAsk(aborted);
          return;
        }

        // A note shown before (a failed save) gives way to the question, and is gone after it.
        note = null;
        question = asked;
        rerender();
      });

    // The next record of "Create another": the form reset, no note, the focus as on open.
    const restart = (): void => {
      if (cleanupSignal.aborted) return;
      note = null;
      mount?.getForm()?.reset();
      onRestart();
      rerender();
      mount?.focusStart();
    };

    // Everything past a passed validation.
    const proceed = (button: ButtonConfig, stopSpinner: () => void, form: HTMLFormElement | null): void => {
      if (resolve) {
        resolve(answerOf(button));
        return;
      }

      if (button.role === 'confirm' || button.action !== undefined) {
        // An action without validation has not looked the form up yet.
        const source = form ?? mount?.getForm() ?? null;
        const data = source ? new FormDialogData(source) : new FormDialogData();
        formFlow?.submit(data, raiseNote, stopSpinner, button.action ?? 'confirm', ask, createAnother, restart);
      } else {
        formFlow?.cancel(stopSpinner, ask);
      }
    };

    // The checks of a validating button of a form dialog: a form that confirms itself
    // (FormConfirm) replaces the others; else the browser's (unless turned off), then the
    // caller's `validate`. The spinner — and the busy flag with it — keeps running into
    // proceed(): a form dialog hands stopSpinner() on to the attempt, so the server
    // round-trip continues the same spinner the validation started. A late outcome, after
    // the dialog was settled (Cancel, Escape, an abort), is dropped. A rejection counts as
    // invalid: the dialog stays open.
    const validateThenProceed = (button: ButtonConfig, stopSpinner: () => void): void => {
      const form = mount?.getForm() ?? null;

      // The caller's own check failed; it owns showing why, but not where to look next:
      // the focus goes back to the marked field.
      const invalid = (): void => {
        stopSpinner();
        if (!cleanupSignal.aborted) mount?.focusFirstInvalid();
      };

      form?.requestSubmit();

      // Skipped when the caller turned native validation off: the form carries
      // `novalidate`, so requestSubmit() above no longer gates on constraints either,
      // and the validator below is the only verdict.
      if (nativeValidation(spec) && !(form?.reportValidity() ?? true)) {
        stopSpinner(); // keep the dialog open so the user can fix the form
        return;
      }

      const validate = formConfig(spec).validate;
      if (!validate) {
        proceed(button, stopSpinner, form);
        return;
      }

      whenSettled(
        validate(form!),
        (valid) => (valid && !cleanupSignal.aborted ? proceed(button, stopSpinner, form) : invalid()),
        stopSpinner,
      );
    };

    // Busy state lives here, not in the element: it is view state like any other, so it
    // travels in the spec and the renderer renders it — which is what lets a caller's own
    // action button show its own spinner.
    const setLoading = (index: number, loading: boolean): void => {
      const target = buttonViews[index];
      if (target === undefined || target.loading === loading) {
        return;
      }
      target.loading = loading;
      rerender();
    };

    const onButtonClick = (button: ButtonConfig, index: number): void => {
      // A request to close that waits for a submit's answer (see FormAttempt.signal) is not made
      // twice: its Cancel spins already.
      if (button.role === 'cancel' && formFlow?.closeWaits()) {
        return;
      }

      // Claimed before the spinner timer even starts, so the guard covers the window
      // the delayed `inert` cannot. A dropped click starts no timer either, so it
      // leaves no flash behind.
      // An action submits even without validation, so it claims the flag too.
      const claimsBusy = spec.allowsForm && (button.validate || button.action !== undefined);
      if (claimsBusy && busy) {
        return;
      }

      const timer = setTimeout(() => setLoading(index, true), BUTTON_SPINNER_DELAY_MS);
      // Per click, so releasing is idempotent and a button that never claimed the flag
      // can't release someone else's.
      let holdsBusy = claimsBusy;
      busy ||= claimsBusy;

      const stopSpinner = (): void => {
        clearTimeout(timer);
        setLoading(index, false);
        if (holdsBusy) {
          holdsBusy = false;
          busy = false;
        }
      };
      clearPendingSpinner = () => clearTimeout(timer);

      if (spec.allowsForm && button.validate) {
        validateThenProceed(button, stopSpinner);
      } else {
        proceed(button, stopSpinner, null);
      }
    };

    // Their texts are refreshed in place (see refresh): the array's identity has to survive.
    const buttonViews = spec.buttons.map((button, index) =>
      buttonView(button, buttonText(button, spec.config.buttons), () => onButtonClick(button, index))
    );

    // Escape and the close (X) button. If the dialog has a Cancel button, drive its exact
    // click path so the pending spinner shows on it, just like a real click.
    //
    // Otherwise the dialog is a message (info/success/warn/error — only an OK button), and
    // there is nothing to cancel: dismissing a message *is* acknowledging it, so Escape
    // resolves as "ok" rather than as canceled. A dialog can be canceled exactly when it
    // has a Cancel button; for the message dialogs the canceled branch is reachable only
    // by abort.
    const cancelIndex = spec.buttons.findIndex((button) => button.role === 'cancel');
    const closeAsCancel = (): void => {
      // While a question is asked, the close button cancels it (Escape too, unless the
      // question says otherwise: see `onCancel` below).
      if (question) {
        question.dismiss();
      } else if (cancelIndex >= 0) {
        buttonViews[cancelIndex]?.onClick();
      } else if (formFlow) {
        formFlow.cancel(() => {}, ask);
      } else {
        resolve?.({ canceled: false, action: 'ok', data: undefined });
      }
    };

    cleanupSignal.addEventListener(
      'abort',
      () => {
        question?.abort();
        answered = true;
        rerender();
      },
      { once: true },
    );

    // The built-in icons are fresh nodes per call, so resolving on every render would
    // hand the renderer a different value each time and defeat its identity check. Cached
    // against the config field the resolution depends on.
    let iconCache: { key: unknown; value: DialogContent } | null = null;
    const currentIcon = (): DialogContent => {
      const key = spec.config.icon;
      if (!iconCache || iconCache.key !== key) {
        iconCache = { key, value: iconFor(spec) };
      }
      return iconCache.value;
    };

    // A question asks again, a message shows again.
    const optOutView = (): { label: string; checked: boolean } | null => {
      if (!spec.dontAskAgain) return null;
      const asks = spec.dialogType === 'confirm' || spec.dialogType === 'decide';
      return { label: getText(asks ? 'dialogLabelDontAskAgain' : 'dialogLabelDontShowAgain'), checked: optedOut };
    };

    const createAnotherView = (): { label: string; checked: boolean } | null =>
      spec.allowsForm && formConfig(spec).createAnother === true
        ? { label: getText('dialogLabelCreateAnother'), checked: createAnother }
        : null;

    // A progress dialog the user cannot stop has no close button, and Escape does nothing. Nor has a question
    // that must be answered (DecideDialogConfig.answerRequired).
    const closable = spec.dialogType === 'progress' ? spec.config.cancelable === true : !spec.answerRequired;

    const progressView = (): { value: number | null; status: string } | null => {
      if (spec.dialogType !== 'progress') return null;
      const value = spec.config.value;
      return {
        value: typeof value === 'number' ? Math.min(1, Math.max(0, value)) : null,
        status: spec.config.status ?? '',
      };
    };

    // Valid: by the browser's constraints (unless turned off).
    const formInvalid = (): boolean => disableInvalid && nativeValidation(spec) && !nativeValid;

    const currentButtons = (): readonly DialogButtonView[] => {
      if (question) return question.views;
      if (answered) return buttonViews.map((view) => ({ ...view, disabled: !view.loading }));
      if (formInvalid()) {
        return buttonViews.map((view, index) => (spec.buttons[index]?.validate ? { ...view, invalid: true } : view));
      }
      return buttonViews;
    };

    // Reads spec.config fresh on every call, so an update() only has to mutate the config
    // and re-run this.
    const buildSpec = (): DialogSpec => ({
      props: {
        dialogType: spec.dialogType,
        critical: spec.critical,
        surface: spec.config.surface ?? 'dialog',
        width: spec.config.width ?? 'default',
        maximizable: spec.config.maximizable ?? false,
        maximized,
        loadingLabel: getText('dialogLoading'),
        closable,
        progress: progressView(),
        optOut: optOutView(),
        onOptOutChange: (checked) => {
          optedOut = checked;
          rerender();
        },
        createAnother: createAnotherView(),
        onCreateAnotherChange: (checked) => {
          createAnother = checked;
          rerender();
        },
        onValidityChange: (valid) => {
          nativeValid = valid;
          if (disableInvalid) rerender();
        },
        detailsLabel: getText('dialogLabelDetails'),
        copyLabel: getText('dialogLabelCopy'),
        copiedLabel: getText('dialogLabelCopied'),
        onToggleMaximize: toggleMaximize,
        styles: spec.config.styles ?? null,
        hasForm: spec.allowsForm,
        nativeValidation: nativeValidation(spec),
        buttons: currentButtons(),
        // Enter triggers the primary (first) button — except on critical dialogs, where
        // there's no default so a destructive action can't be confirmed by accident.
        // Nothing while asking: Enter must not answer a question like "Discard?". Nor in a
        // progress dialog: its only button is Cancel.
        defaultButtonIndex: answered || question || spec.critical || spec.dialogType === 'progress' ? null : 0,
        spinnerOnly: false,
        // A question is shown in the note's box (and replaces a note shown before).
        note: question?.note ?? note,
        asking: question !== null,
        askTitle: question?.title,
        onCancel: answered || !closable ? () => {} : () => (question ? question.escape() : closeAsCancel()),
        onNoteDismiss: dismissNote,
      },
      slots: {
        icon: currentIcon(),
        title: spec.config.title ?? getText(spec.titleKey ?? defaultTitles[spec.dialogType]),
        subtitle: spec.config.subtitle,
        headerActions: spec.config.headerActions,
        intro: spec.config.intro,
        content: spec.config.content,
        outro: spec.config.outro,
        // A form's content is the form: no details (`FormDialogConfig` has none; an
        // `update()` may still pass them).
        details: spec.allowsForm ? null : spec.config.details,
      },
    });

    if (userSignal) {
      userSignal.addEventListener('abort', settleAborted, {
        once: true,
        signal: cleanupSignal,
      });
    }

    // Re-render from the current config — used both by the patch function below and by
    // the renderer's `requestRender`. Button *text* is refreshed in place rather than by
    // rebuilding buttonViews: that array is captured by closeAsCancel and the click
    // handlers, so its identity has to survive. Slots whose value is unchanged are diffed
    // rather than rebuilt by the renderer, which is what keeps the caller's content — and
    // anything typed into it — intact.
    const refresh = (): void => {
      spec.buttons.forEach((button, index) => {
        const view = buttonViews[index];

        if (view !== undefined) {
          view.text = buttonText(button, spec.config.buttons);
        }
      });
      rerender();
    };
    currentRefresh = refresh;

    // One call whether this is the scope's first dialog, a swap from the spinner
    // placeholder, or a swap from the previous dialog: the mount layer crossfades
    // whatever is already on screen and the element never closes.
    ensureMount().show(buildSpec());

    // Re-render the live dialog from a patched config.
    return (patch) => {
      // `buttons` by key: a patch changes only the texts it gives.
      const buttons = patch.buttons ? { ...spec.config.buttons, ...patch.buttons } : spec.config.buttons;
      Object.assign(spec.config, patch, { buttons });
      refresh();
    };
  }

  function openDialog<R extends AnyDialogResult>(spec: OpenDialogSpec): DialogHandle<R> {
    const settlement = createSettlement<R>();
    const update = showDialog(spec, settlement, { resolve: (result) => settlement.settle(result as R) });

    return handleOf(settlement, update);
  }

  // The library's own discard question (FormAttempt.askDiscard, and the one a dirty
  // `<Form>` asks by itself).
  const askDiscard = (ask: Ask): Promise<boolean> =>
    // Escape answers Discard: a second Escape leaves the form. Said in a line below the
    // question, only where there is a keyboard.
    ask({
      content: matchMedia('(hover: hover)').matches
        ? `${getText('dialogQuestionDiscard')}\n${getText('dialogHintEscapeDiscards')}`
        : getText('dialogQuestionDiscard'),
      buttons: { confirm: getText('dialogButtonDiscard'), cancel: getText('dialogButtonKeepEditing') },
      critical: true,
      title: getText('dialogTitleUnsavedChanges'),
      escapeConfirms: true,
    }).then((result) => !result.canceled);

  // A form dialog: its handle, and its attempts for a loop. While nobody loops, the first valid
  // submit is accepted at once; a loop gets each submit to accept() or reject() (the latter
  // keeping the same dialog open and showing a note). `iterating` flips only when someone
  // actually asks for the attempts. The flow works with any action; the methods' types say which.
  // `resultOf`: what the answer's `result` is (what the dialog's `process` returned).
  function openForm(spec: OpenDialogSpec, resultOf: () => unknown = () => undefined): {
    handle: DialogHandle<FormDialogResult<string, unknown>>;
    attempts: () => AsyncIterator<AnyFormAttempt>;
  } {
    const queue = createAttemptQueue();
    const settlement = createSettlement<FormDialogResult<string, unknown>>(() => queue.end());
    const confirmDiscard = formConfig(spec).confirmDiscard === true;
    let iterating = false;

    // Whether the user changed the form: watched only for a dialog that asks before it discards.
    let changes: FormChanges | null = null;

    const formFlow = createFormFlow({
      guardClose: () => formConfig(spec).guardClose === true,
      confirmDiscard: () => confirmDiscard,
      isChanged: () => changes?.changed() ?? false,
      queue,
      isIterating: () => iterating,
      settle: (result) => settlement.settle(result.canceled ? result : { ...result, result: resultOf() }),
      askDiscard,
    });

    const update = showDialog(spec, settlement, { formFlow, onRestart: () => changes?.reset() });

    // Not for a dialog that was aborted before it opened: it has no element.
    if (confirmDiscard && !settlement.settled) {
      changes = ensureMount().watchFormChanges(settlement.cleanup);
    }

    return {
      handle: handleOf(settlement, update),
      attempts: () => {
        iterating = true;
        // A loop that is left while the dialog is open answers nothing any more: the dialog goes.
        return queue.iterator(() => settlement.abort.abort());
      },
    };
  }

  // A form dialog that is only awaited, its attempts answered here for its `process` (none: the first valid
  // submit closes it). The answer's `result` is what the `process` of the submit that closed it returned.
  function openProcessedForm(
    spec: OpenDialogSpec,
    process: AnyProcess | undefined,
    errorText: ErrorText,
  ): DialogHandle<FormDialogResult<string, unknown>> {
    let processed: unknown;
    const { handle, attempts } = openForm(spec, () => processed);

    if (process !== undefined) {
      void processSubmits(
        { [Symbol.asyncIterator]: attempts },
        process,
        errorText,
        () => getText('dialogSubmitFailed'),
        (result) => {
          processed = result;
        },
      );
    }

    return handle;
  }

  // A form that is only awaited (DialogMethods.form).
  function openAwaitedForm<A extends string, R>(
    formConfig: AnyDialogConfig & { process?: AnyProcess; errorText?: ErrorText },
  ): DialogHandle<FormDialogResult<A, R>> {
    const handle = openProcessedForm(open('form', formConfig), formConfig.process, formConfig.errorText);

    return handle as DialogHandle<FormDialogResult<A, R>>;
  }

  // A form whose attempts the caller loops over (DialogMethods.formAttempts).
  function openFormAttempts<A extends string, T extends AnyFormAttempt>(
    formConfig: AnyDialogConfig,
  ): FormAttemptsHandle<A, T> {
    const { handle, attempts } = openForm(open('form', formConfig));

    // Object.assign keeps the handle's `pending` getter. No `process`, so the answer's result is `undefined`.
    const iterable: FormAttemptsHandle<string, AnyFormAttempt> = Object.assign(
      handle as DialogHandle<FormDialogResult<string>>,
      { [Symbol.asyncIterator]: attempts },
    );

    return iterable as FormAttemptsHandle<A, T>;
  }

  // A progress dialog: a task of the caller's, which ends it by disposing the handle. A
  // cancel (the button, Escape, the close button) and an abort settle the dialog and abort
  // the signal: an aborted one is gone at once, a canceled one stays, its Cancel spinning
  // and its buttons disabled (answered), until the handle is disposed.
  function openProgress(spec: OpenDialogSpec): ProgressDialogHandle {
    const settlement = createSettlement<AnyDialogResult>();
    const stop = new AbortController();
    const update = showDialog(spec, settlement, {
      resolve: (result) => {
        stop.abort();
        settlement.settle(result);
      },
    });

    const dispose = (): void => settlement.settle(dismissed);
    return {
      signal: stop.signal,
      update: (patch) => {
        if (!settlement.settled) update(patch);
      },
      dispose,
      [Symbol.dispose]: dispose,
    };
  }

  // A prompt: a form dialog whose content is one text field of this package; its answer is the field's text.
  function openPrompt<R>(
    promptConfig: PromptDialogConfig & Partial<Pick<PromptProcessConfig, 'process' | 'errorText'>>,
  ): DialogHandle<PromptDialogResult<R>> {
    const { label, value, placeholder, required, maxLength, selection, process, errorText, ...dialogConfig } =
      promptConfig;

    const field = createPromptField({ label, value, placeholder, required, maxLength, selection });
    const textOf = (data: FormDialogData): string => data.string(PROMPT_FIELD_NAME, '');

    // The text `process` gave the answer in place of the typed one (PromptAttempt.accept).
    let replacement: string | undefined;

    // The form's attempt as a prompt's: the text in place of the form's data.
    const processText = process && ((attempt: FormAttempt<string>): unknown => {
      const given: PromptAttempt = {
        value: textOf(attempt.data),
        signal: attempt.signal,
        accept(text) {
          replacement = text ?? replacement;
        },
        reject: (note) => attempt.reject(note),
        ask: (askConfig) => attempt.ask(askConfig),
        askDiscard: () => attempt.askDiscard(),
      };

      replacement = undefined;

      return process(given);
    });

    const form = openProcessedForm(
      { ...open('form', { ...dialogConfig, content: field }), titleKey: 'dialogTitlePrompt' },
      processText,
      errorText,
    );

    return {
      get pending() {
        return form.pending;
      },
      abort: () => form.abort(),
      // The content is the field: it stays.
      update: ({ content: _content, details: _details, ...patch }) => form.update(patch),
      then: (onFulfilled, onRejected) =>
        form
          .then((result): PromptDialogResult<R> =>
            result.canceled
              ? result
              : {
                canceled: false,
                action: 'confirm',
                value: replacement ?? textOf(result.data),
                result: result.result as R,
              }
          )
          .then(onFulfilled, onRejected),
    };
  }

  const open = (dialogType: DialogType, dialogConfig: AnyDialogConfig): OpenDialogSpec => {
    const critical = dialogConfig.critical === true;
    // A progress dialog has its Cancel only when the user may stop it.
    const builtIn = dialogType === 'progress' && !dialogConfig.cancelable ? [] : builtInButtons(dialogType, critical);
    const optOut = !critical && dialogType !== 'form' && dialogType !== 'progress';
    // A question that must be answered has no Cancel (DecideDialogConfig.answerRequired).
    const answerRequired = dialogType === 'decide' && dialogConfig.answerRequired === true;
    const shown = answerRequired ? builtIn.filter((button) => button.role !== 'cancel') : builtIn;
    return {
      dialogType,
      critical,
      config: dialogConfig,
      buttons: withOwnButtons(shown, dialogConfig.buttons),
      dontAskAgain: optOut && dialogConfig.dontAskAgain === true,
      allowsForm: dialogType === 'form',
      answerRequired,
    };
  };

  const scope: DialogScope = {
    info: (c) => openDialog<MessageDialogResult>(open('info', c)),
    success: (c) => openDialog<MessageDialogResult>(open('success', c)),
    warn: (c) => openDialog<MessageDialogResult>(open('warn', c)),
    error: (c) => openDialog<MessageDialogResult>(open('error', c)),
    confirm: (c) => openDialog<ConfirmDialogResult>(open('confirm', c)),
    decide: (c) => openDialog(open('decide', c)),
    form: (c) => openAwaitedForm(c as AnyDialogConfig & { process?: AnyProcess; errorText?: ErrorText }),
    formAttempts: (c) => openFormAttempts(c),
    prompt: (c) => openPrompt(c as PromptDialogConfig & Partial<Pick<PromptProcessConfig, 'process' | 'errorText'>>),
    progress: (c) => openProgress(open('progress', c)),

    dispose(): void {
      // Aborting first is what settles any dialog still pending (see scopeLifetime).
      scopeLifetime.abort();
      teardownCurrent();
      onClosed?.();
    },

    // So a scope works with `using`.
    [Symbol.dispose](): void {
      scope.dispose();
    },
  };

  return scope;
}
