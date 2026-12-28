import type { DialogWidth } from 'picoui';

import type { AnyEntity, FieldMap } from '../api/index.js';
import type { ViewDialogs } from '../shared/overlays.js';
import { isEntity, isList } from '../shared/utils.js';
import type { FormItemOf, FormLayoutOf } from '../shared/views.js';
import { pathOfView } from '../shared/views.js';
import type { KitTexts } from '../texts/texts.js';
import type { FormModel, FormOptions } from './form.js';
import { createForm } from './form.js';

export type { FormContent, FormDialogKit, FormDialogOptions, OpenForm };
export { createOpenForm };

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

type OpenForm<C> = (source: FieldMap | AnyEntity, options: FormDialogOptions<C>) => Promise<Values | undefined>;

/**
 * Opens a form of fields or of an entity in a dialog, its fields by their types. Resolves with the values once
 * `submit` is done (the dialog stays open, with the backend's messages, while it fails), `undefined` when canceled.
 * A request to close it with changes asks first.
 */
function createOpenForm<C>({ texts, dialogs, showForm }: FormDialogKit<C>): OpenForm<C> {
  return async (source, options) => {
    const { fixed = {}, content: component } = options;
    const layout = layoutOf(source, options.layout, fixed);
    let done: Values | undefined;

    const submit = async (values: Values) => {
      const all = { ...values, ...fixed };

      await options.submit?.(all);
      done = all;
    };

    const form = createForm(
      source,
      { initial: options.initial, labels: options.labels, only: layout.flat().map(pathOfView), submit },
      texts,
    );

    const dialog = dialogs.form({
      title: options.title,
      // Room for a row of two fields.
      width: options.width ?? 'medium',
      ...(options.subtitle === undefined ? {} : { subtitle: options.subtitle }),
      ...(options.maximizable === undefined ? {} : { maximizable: options.maximizable }),
      ...(options.createAnother === undefined ? {} : { createAnother: options.createAnother }),
      content: showForm(form, { layout, component, fixed }),
      buttons: { confirm: options.confirm ?? texts.kit('save') },
      nativeValidation: false,
      guardClose: true,
    });

    for await (const attempt of dialog) {
      if (attempt.kind === 'close') {
        if (form.core.changed() && !(await attempt.askDiscard())) {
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
        form.core.reset();
      }

      attempt.accept();
    }

    return (await dialog).canceled ? undefined : done;
  };
}

// The fields the dialog shows: the given ones, else every one that is edited; not the fixed ones.
function layoutOf<C>(
  source: FieldMap | AnyEntity,
  given: FormLayoutOf<C> | undefined,
  fixed: Values,
): FormLayoutOf<C> {
  const fields = isEntity(source) ? source.fields : source;
  const isShown = (item: FormItemOf<C>) => !(pathOfView(item) in fixed);
  const edited = () => Object.keys(fields).filter((key) => fields[key]?.computed === false && !fields[key].readOnly);

  return (given ?? edited())
    .map((item) => (isList(item) ? item.filter(isShown) : item))
    .filter((item) => (isList(item) ? item.length > 0 : isShown(item)));
}
