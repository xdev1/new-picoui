// -------------------------------------------------------------------
// A form dialog's flow: its submits and requests to close, accepted at once or handed to
// the caller's `for await` (see FormDialogHandle).
// -------------------------------------------------------------------

import type { FormAskConfig, FormAskResult, FormDialogResult } from '../../../api/dialogs/dialog.js';
import type { FormDialogData } from '../form-data.js';
import type { ResolvedNote } from '../view.js';
import type { AttemptQueue } from './attempt-queue.js';

export type { Ask, AskConfig, FormFlow, FormFlowOptions };
export { createFormFlow };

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
}

interface FormFlowOptions {
  /** The caller decides about closing (FormDialogConfig.guardClose), asked at each request to close. */
  guardClose: () => boolean;
  queue: AttemptQueue;
  /** Whether the caller has started a `for await`. */
  isIterating: () => boolean;
  settle: (result: FormDialogResult<string>) => void;
  /** The library's own discard question. */
  askDiscard: (ask: Ask) => Promise<boolean>;
}

function createFormFlow({ guardClose, queue, isIterating, settle, askDiscard }: FormFlowOptions): FormFlow {
  // A request to close is being decided (asked, or in the loop): one at a time.
  let closePending = false;

  const dismiss = (): void => settle({ canceled: true, aborted: false });

  return {
    submit(data, raiseNote, stopSpinner, action, ask, another, restart) {
      if (!isIterating()) {
        settle({ canceled: false, action, data });
        return;
      }

      queue.push({
        kind: 'submit',
        action,
        data,
        another,
        ask,
        askDiscard: () => askDiscard(ask),
        accept(replacement) {
          // "Create another" checked: the dialog stays for the next record.
          if (another) {
            stopSpinner();
            restart();
            return;
          }
          settle({ canceled: false, action, data: replacement ?? data });
        },
        reject(note) {
          stopSpinner();
          // Without a note: only kept open (the form shows its errors at its fields).
          if (note === undefined) return;
          const { message, title } = typeof note === 'string' ? { message: note, title: undefined } : note;
          raiseNote({ title, message, tone: 'error' });
        },
      });
    },

    cancel(stopSpinner, ask) {
      const guarded = guardClose() && isIterating();
      if (!guarded) {
        dismiss();
        return;
      }

      // No spinner on Cancel while the request is decided.
      stopSpinner();
      if (closePending) return;
      closePending = true;

      if (guarded) {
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
        return;
      }

      // The content says it has changes (`<Form dirty>`): ask first, in the footer.
      void askDiscard(ask).then((discard) => {
        closePending = false;
        if (discard) dismiss();
      });
    },

    abort() {
      settle({ canceled: true, aborted: true });
    },
  };
}
