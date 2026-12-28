import type { DialogWidth } from 'picoui';

import type { AnyEntity, FieldMap, FileStore } from '../api/index.js';
import { editedKeys } from '../shared/model.js';
import type { ViewDialogs } from '../shared/overlays.js';
import { isEntity } from '../shared/utils.js';
import type { FormLayoutOf } from '../shared/views.js';
import { isBeside, isTab, itemsOf, mapLayout, pathOfView } from '../shared/views.js';
import type { KitTexts } from '../texts/texts.js';
import type { FormModel, FormOptions } from './form.js';
import { createForm } from './form.js';

export type { FormContent, FormDialogKit, FormDialogOptions, OpenForm, PreparedForm };
export { createOpenForm, prepareForm };

type Values = Readonly<Record<string, unknown>>;

/** What a form's dialog shows: the form's fields, or a component of the app's that gets the form. */
type FormContent<C> = {
  readonly layout: FormLayoutOf<C>;
  /** An `object` for this code: only the stack knows what it is. */
  readonly component?: object | undefined;
  readonly fixed: Values;
};

/** What a form's dialog needs of its app and its stack. */
type FormDialogKit<C> = {
  readonly texts: KitTexts;
  readonly dialogs: ViewDialogs<C>;
  /** The files' port, for the fields with files. */
  readonly files?: FileStore | undefined;
  /** A form as the stack's content; it attaches the form to an element of the content. */
  showForm(form: FormModel, content: FormContent<C>): C;
};

type FormDialogOptions<C> = Omit<FormOptions, 'only'> & {
  readonly title: string;
  readonly subtitle?: string;
  readonly width?: DialogWidth;
  readonly maximizable?: boolean;
  readonly layout?: FormLayoutOf<C>;
  /** A component of the app's in place of the fields. */
  readonly content?: object;
  readonly confirm?: string;
  readonly createAnother?: boolean;
  readonly fixed?: Values;
};

/** A form with what a place shows of it. */
type PreparedForm<C> = { readonly form: FormModel; readonly content: FormContent<C> };

type OpenForm<C> = (source: FieldMap | AnyEntity, options: FormDialogOptions<C>) => Promise<Values | undefined>;

/** A form with its fields (or the app's content for them); `submit` gets the fixed values too. */
function prepareForm<C>(
  source: FieldMap | AnyEntity,
  { initial, labels, layout: given, content: component, fixed = {}, submit }: Omit<FormDialogOptions<C>, 'title'>,
  texts: KitTexts,
  files?: FileStore,
): PreparedForm<C> {
  const layout = layoutOf(source, given, fixed);
  const only = itemsOf(layout).map(pathOfView);
  const form = createForm(
    source,
    { initial, labels, only, submit: (values) => submit?.({ ...values, ...fixed }), files: () => files },
    texts,
  );

  return { form, content: { layout, component, fixed } };
}

/**
 * Opens a form of fields or of an entity in a dialog, its fields by their types. Resolves with the values once
 * `submit` is done (the dialog stays open, with the backend's messages, while it fails), `undefined` when canceled.
 * A request to close it with changes asks first.
 */
function createOpenForm<C>({ texts, dialogs, files, showForm }: FormDialogKit<C>): OpenForm<C> {
  return async (source, options) => {
    let done: Values | undefined;

    const submit = async (values: Values) => {
      await options.submit?.(values);
      done = values;
    };

    const { form, content } = prepareForm(source, { ...options, submit }, texts, files);

    const dialog = dialogs.form({
      title: options.title,
      width: options.width ?? (hasSectionsBeside(content.layout) ? 'wide' : 'medium'),
      ...(options.subtitle === undefined ? {} : { subtitle: options.subtitle }),
      ...(options.maximizable === undefined ? {} : { maximizable: options.maximizable }),
      ...(options.createAnother === undefined ? {} : { createAnother: options.createAnother }),
      content: showForm(form, content),
      buttons: { confirm: options.confirm ?? texts.kit('save') },
      nativeValidation: false,
      guardClose: true,
    });

    for await (const attempt of dialog) {
      if (attempt.kind === 'close') {
        if (form.changed() && !(await attempt.askDiscard())) {
          attempt.reject();
        } else {
          attempt.accept();
        }

        continue;
      }

      const outcome = await form.requestSubmit();

      if (!outcome.ok) {
        attempt.reject(outcome.error);
        // Once the dialog has rendered: its content takes no focus while the button spins.
        requestAnimationFrame(form.focusInvalid);

        continue;
      }

      if (attempt.another) {
        form.reset();
      }

      attempt.accept();
    }

    form.release();

    return (await dialog).canceled ? undefined : done;
  };
}

// Side by side they need more room than a row of two fields.
const hasSectionsBeside = <C>(layout: FormLayoutOf<C>): boolean =>
  layout.some((entry) => isBeside(entry) || (isTab(entry) && entry.fields.some((each) => isBeside(each))));

// The fields the dialog shows: the given ones, else every one that is edited; not the fixed ones.
function layoutOf<C>(
  source: FieldMap | AnyEntity,
  given: FormLayoutOf<C> | undefined,
  fixed: Values,
): FormLayoutOf<C> {
  const layout: FormLayoutOf<C> = given ?? editedKeys(isEntity(source) ? source.fields : source);

  return mapLayout(layout, (item) => (pathOfView(item) in fixed ? [] : [item]));
}
