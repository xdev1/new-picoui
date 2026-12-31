import type { FileValue, WriteResult } from 'domain-spec';

import type { FileItem, UploadFunction } from 'picoui';
import { focusRevealed } from 'picoui/internal';

import type { FormCore } from './form-core.js';
import type { Place } from './places.js';

export type { FieldsForm, FileStage, SubmitOutcome };
export { createFieldsForm };

type SubmitOutcome<R> = { readonly ok: true; readonly value: R } | { readonly ok: false };

/** The server's part for the files of a form. */
type FileStage = {
  upload(
    file: File,
    options: { readonly signal: AbortSignal; readonly onProgress: (fraction: number) => void },
  ): Promise<FileValue>;
  discard(files: readonly FileValue[]): Promise<void>;
};

/** A form with its fields on the page: the submit, the focus, the uploaded files. */
type FieldsForm = {
  readonly core: FormCore;
  /** The `<form>`, or an element in it: how the form finds its fields. Gives the function that ends it. */
  attach(element: Element | null): () => void;
  /** A field is on the page; gives the function that ends it. */
  place(path: string): () => void;
  /** Checks and saves; when that fails, the messages show and the first field with one takes the focus. */
  submit<R>(save: () => Promise<WriteResult<R>>): Promise<SubmitOutcome<R>>;
  readonly upload: UploadFunction;
  /** What picoui's file upload of a field has now. */
  changeFile(path: string, items: readonly FileItem[]): void;
  /** Whether a file was uploaded in this form. */
  isStaged(file: unknown): boolean;
  /** The form is given up: what was uploaded and not saved goes. */
  release(): void;
};

/** `name` is said where the app's content has a mistake. */
function createFieldsForm(name: string, core: FormCore, files: FileStage): FieldsForm {
  const elements = new Set<Element>();
  const placed: string[] = [];
  const staged = new Map<string, FileValue>();
  const starts = new Map(
    core.places.filter(({ field }) => field.kind === 'file').map(({ path }) => [path, core.value(path)]),
  );

  const isStaged = (file: unknown) => staged.has((file as FileValue | undefined)?.id ?? '');

  const fields = () => {
    const element = [...elements].map((each) => each.closest('form')).find((each) => each !== null);

    return [...(element?.elements ?? [])] as HTMLInputElement[];
  };

  const wrong = (): readonly Place[] =>
    core.places.filter(({ path }) => core.asked(path) && core.message(path) !== undefined);

  const focusInvalid = () => {
    const paths = new Set(wrong().map(({ path }) => path));
    const field = fields().find((each) => paths.has(each.name));

    if (field === undefined) {
      return;
    }

    focusRevealed(field);

    // picoui's file upload takes the focus by a click on it, as by one on its label.
    if (core.places.some(({ path, field: { kind } }) => path === field.name && kind === 'file')) {
      field.click();
    }
  };

  // What the user cannot correct, as the app's content leaves the field out: the form's own message says it.
  const reportLost = () => {
    const lost = [
      ...core.strays(),
      ...wrong().filter(({ path }) => !placed.includes(path)).flatMap(({ path }) => core.message(path)?.problem ?? []),
    ];

    if (lost.length > 0) {
      console.error(
        `app-kit: the form of "${name}" does not show what is wrong: ${
          lost.map(({ field, code }) => `${field} (${code})`).join()
        }`,
      );
      core.fail({ kind: 'invalid', problems: lost });
    }
  };

  const save = async <R>(run: () => Promise<WriteResult<R>>): Promise<SubmitOutcome<R>> => {
    try {
      const result = await run();

      if (result.ok) {
        core.places.forEach(({ path }) => staged.delete((core.value(path) as FileValue | null | undefined)?.id ?? ''));

        return result;
      }

      if (result.error.kind !== 'invalid') {
        core.fail(result.error);
      } else {
        const strays = core.refuse(result.error.problems);

        if (strays.length > 0) {
          core.fail({ kind: 'invalid', problems: strays });
        } else {
          reportLost();
        }
      }
    } catch (error) {
      console.error(error);
      core.fail('failed');
    }

    return { ok: false };
  };

  return {
    core,
    attach: (element) => {
      if (element !== null) {
        elements.add(element);
      }

      return () => void elements.delete(element as Element);
    },
    place: (path) => {
      placed.push(path);

      return () => void placed.splice(placed.indexOf(path), 1);
    },
    submit: async (run) => {
      if (core.submitting()) {
        return { ok: false };
      }

      // A bad input is the field's own (a text that is no number, an upload not done): no check knows of it.
      const bad = fields().find((each) => each.validity?.badInput === true);

      if (bad !== undefined) {
        bad.reportValidity();

        return { ok: false };
      }

      if (!core.attempt()) {
        reportLost();
        focusInvalid();

        return { ok: false };
      }

      core.setSubmitting(true);

      const outcome = await save(run).finally(() => core.setSubmitting(false));

      if (!outcome.ok) {
        // Once the form has rendered: it takes no focus while it is saved.
        requestAnimationFrame(focusInvalid);
      }

      return outcome;
    },
    upload: async ({ file, signal, onProgress }) => {
      const stored = await files.upload(file, { signal, onProgress });

      staged.set(stored.id, stored);

      return stored.id;
    },
    changeFile: (path, items) => {
      const stored = items.map(({ result }) => staged.get(result ?? '')).findLast((each) => each !== undefined);

      // Not with each step of an upload's progress.
      if (stored !== undefined ? stored !== core.value(path) : isStaged(core.value(path))) {
        core.change(path, stored ?? starts.get(path));
      }
    },
    isStaged,
    release: () => {
      const given = [...staged.values()];

      staged.clear();

      if (given.length > 0) {
        files.discard(given).catch((error: unknown) => console.error(error));
      }
    },
  };
}
