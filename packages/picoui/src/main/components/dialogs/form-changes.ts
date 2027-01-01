// -------------------------------------------------------------------
// Whether the user changed a form dialog's form (FormDialogConfig.confirmDiscard).
// -------------------------------------------------------------------

export type { FormChanges };
export { watchFormChanges };

interface FormChanges {
  /** Whether the form's values are others than before the user's first key or click in the dialog. */
  changed(): boolean;
  /** The form starts anew (the next record of "Create another"). */
  reset(): void;
}

// What precedes a change by the user: the form's values are read before the first of them.
const firstActions = ['keydown', 'pointerdown', 'beforeinput'] as const;

const changeEvents = ['input', 'change'] as const;

// The form's values as one text, to compare. A file by what tells it apart.
function valuesOf(form: HTMLFormElement): string {
  const entries = [...new FormData(form)].map(([name, value]) =>
    typeof value === 'string' ? [name, value] : [name, value.name, value.size, value.lastModified]
  );

  return JSON.stringify(entries);
}

// Whether a change of this element shows in the form's values: a named field of the form.
function isInValues(form: HTMLFormElement, target: EventTarget | null): boolean {
  const name = (target as { name?: unknown } | null)?.name;

  return typeof name === 'string' && name !== '' && [...form.elements].includes(target as Element);
}

// Watches the dialog in `root` until `signal` aborts. The values to compare with are read late, right before the
// user's first action: the content of a framework and the values an app loads are there by then, and are no change.
// `isWatching`: whether the events are this dialog's (not while a scope swaps its dialogs).
function watchFormChanges(
  root: HTMLElement,
  getForm: () => HTMLFormElement | null,
  signal: AbortSignal,
  isWatching: () => boolean,
): FormChanges {
  let start: string | null = null;

  // A change that the form's values do not show (a field without a name, one outside the form's own tree), or one
  // before the values were read (the browser filled a field in): it counts, and cannot be taken back.
  let untold = false;

  const options = { capture: true, signal };

  for (const type of firstActions) {
    root.addEventListener(type, () => {
      const form = getForm();

      if (start === null && form !== null && isWatching()) {
        start = valuesOf(form);
      }
    }, options);
  }

  for (const type of changeEvents) {
    root.addEventListener(type, (event) => {
      const form = getForm();

      if (form === null || !isWatching() || !(event.target instanceof Node) || !form.contains(event.target)) {
        return;
      }

      if (start === null || !isInValues(form, event.target)) {
        untold = true;
      }
    }, options);
  }

  return {
    changed() {
      const form = getForm();

      return untold || (start !== null && form !== null && valuesOf(form) !== start);
    },
    reset() {
      start = null;
      untold = false;
    },
  };
}
