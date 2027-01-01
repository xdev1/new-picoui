// -------------------------------------------------------------------
// A form dialog's flow: its submits and requests to close, accepted at once or handed to
// the caller's loop (see FormAttemptsHandle).
// -------------------------------------------------------------------

import type {
  DialogAborted,
  DialogAnswered,
  DialogDismissed,
  FormAskConfig,
  FormAskResult,
} from '../../../api/dialogs/dialog.js';
import type { FormDialogData } from '../form-data.js';
import type { ResolvedNote } from '../view.js';
import type { AttemptQueue } from './attempt-queue.js';

export type { Ask, AskConfig, FormFlow, FormFlowOptions, FormFlowResult };
export { createFormFlow };

// How a form dialog's flow ends: the form's data, or canceled.
type FormFlowResult = DialogAnswered<string, FormDialogData> | DialogDismissed | DialogAborted;

// A question in place of the dialog's content (FormAttempt.ask), handed in like `raiseNote`:
// it is view state of the dialog that produced the attempt.
// `escapeConfirms` (internal, only the library's discard question so far): Escape answers
// with the confirm button; the close button stays the safe answer. The question says so.
interface AskConfig<A extends string> extends FormAskConfig<A> {
  escapeConfirms?: boolean;
}

type Ask = <A extends string = never>(config: AskConfig<A>) => Promise<FormAskResult<A>>;

// Routes a form dialog's confirm, cancel and abort. `raiseNote`, `ask` and `restart` are
// handed in per call rather than held here: the note, the question and the "Create
// another" checkbox are view state of the dialog that produced the attempt.
interface FormFlow {
  submit(
    data: FormDialogData,
    raiseNote: (note: ResolvedNote) => void,
    stopSpinner: () => void,
    action: string,
    ask: Ask,
    another: boolean,
    restart: () => void,
  ): void;
  cancel(stopSpinner: () => void, ask: Ask): void;
  abort(): void;
  /** Whether a request to close waits for a submit's answer: a second one is not made meanwhile. */
  closeWaits(): boolean;
}

interface FormFlowOptions {
  /** The caller decides about closing (FormAttemptsConfig.guardClose), asked at each request to close. */
  guardClose: () => boolean;
  /** The dialog asks before the user's input is lost (FormDialogConfig.confirmDiscard), asked likewise. */
  confirmDiscard: () => boolean;
  /** Whether the user changed the form (see FormDialogConfig.confirmDiscard). */
  isChanged: () => boolean;
  queue: AttemptQueue;
  /** Whether the dialog's attempts are looped over: by the caller, or for its `process`. */
  isIterating: () => boolean;
  settle: (result: FormFlowResult) => void;
  /** The library's own discard question. */
  askDiscard: (ask: Ask) => Promise<boolean>;
}

// A request to close: the spinner of its Cancel, and the dialog's question.
interface CloseRequest {
  stopSpinner: () => void;
  ask: Ask;
}

// A submit the loop has not answered yet.
interface OpenSubmit {
  /** Aborts the attempt's signal. */
  readonly stop: AbortController;
  /** The request to close that waits for the answer; its Cancel spins meanwhile. */
  closeRequest: CloseRequest | null;
}

function createFormFlow(
  { guardClose, confirmDiscard, isChanged, queue, isIterating, settle, askDiscard }: FormFlowOptions,
): FormFlow {
  // A request to close is with the loop, or with the user (the discard question): one at a time.
  let closePending = false;

  // One at a time too: the dialog takes no second submit before the first is answered.
  let openSubmit: OpenSubmit | null = null;

  // The dialog goes: a submit that is still open is answered by nobody any more.
  const leave = (result: FormFlowResult): void => {
    openSubmit?.stop.abort();
    openSubmit = null;
    settle(result);
  };

  const dismiss = (): void => leave({ canceled: true, aborted: false });

  // A request to close that no submit holds back: the dialog closes; with `guardClose` the loop decides, with
  // `confirmDiscard` and changes the user.
  const close = ({ stopSpinner, ask }: CloseRequest): void => {
    const guarded = guardClose() && isIterating();

    if (!guarded && !(confirmDiscard() && isChanged())) {
      dismiss();
      return;
    }

    // No spinner on Cancel while the request is decided.
    stopSpinner();
    if (closePending) return;
    closePending = true;

    if (!guarded) {
      // Also `false` when the dialog went meanwhile: then there is nothing to dismiss any more.
      void askDiscard(ask).then((discard) => {
        closePending = false;
        if (discard) dismiss();
      });

      return;
    }

    // The caller decides, maybe by asking in a dialog of its own.
    queue.push({
      kind: 'close',
      accept: dismiss,
      reject() {
        closePending = false;
      },
      ask,
      askDiscard: () => askDiscard(ask),
    });
  };

  return {
    submit(data, raiseNote, stopSpinner, action, ask, another, restart) {
      if (!isIterating()) {
        settle({ canceled: false, action, data });
        return;
      }

      const submit: OpenSubmit = { stop: new AbortController(), closeRequest: null };
      openSubmit = submit;

      // The first answer counts, and none once the dialog is gone.
      const isAnswer = (): boolean => {
        if (openSubmit !== submit) return false;
        openSubmit = null;
        return true;
      };

      queue.push({
        kind: 'submit',
        action,
        data,
        another,
        signal: submit.stop.signal,
        ask,
        askDiscard: () => askDiscard(ask),
        accept(replacement) {
          if (!isAnswer()) return;

          // The user asked to close meanwhile, and it was saved all the same: the dialog closes as
          // confirmed, so only the confirming button keeps its spinner.
          const leaving = submit.closeRequest !== null;
          submit.closeRequest?.stopSpinner();

          // "Create another" checked: the dialog stays for the next record.
          if (another && !leaving) {
            stopSpinner();
            restart();
            return;
          }
          settle({ canceled: false, action, data: replacement ?? data });
        },
        reject(note) {
          if (!isAnswer()) return;
          stopSpinner();

          // The user asked to close meanwhile: that goes on now, and no note is shown.
          if (submit.closeRequest !== null) {
            close(submit.closeRequest);
            return;
          }

          // Without a note: only kept open (the form shows its errors at its fields).
          if (note === undefined) return;
          const { message, title } = typeof note === 'string' ? { message: note, title: undefined } : note;
          raiseNote({ title, message, tone: 'error' });
        },
      });
    },

    cancel(stopSpinner, ask) {
      const request: CloseRequest = { stopSpinner, ask };

      // A submit is with the loop: the save is told to stop (the attempt's signal), and the close
      // waits for the attempt's answer, so a saved record never ends as a canceled dialog.
      if (openSubmit !== null) {
        openSubmit.closeRequest ??= request;
        openSubmit.stop.abort();
        return;
      }

      close(request);
    },

    abort() {
      leave({ canceled: true, aborted: true });
    },

    closeWaits: () => openSubmit !== null && openSubmit.closeRequest !== null,
  };
}
