import type { DialogWidth } from 'picoui';

import type { FormParts, FormSettings } from '../../form/typed-form.js';
import type { FormItemOf, FormLayoutOf } from '../../shared/views.js';
import type { ViewComponent, ViewContent } from './content.js';

export type { FormContentProps, FormHandle, FormItemSpec, FormLayoutSpec, FormOptions, OpenFormOptions };

/** The options of a form. */
type FormOptions<F> = FormSettings<F>;

/**
 * A field of a form's layout: its name, or its name and what the app shows for it (`render`, with
 * its binding).
 */
type FormItemSpec = FormItemOf<ViewContent>;

/** A form's fields in their order; an array of several is one row, with sections and tabs (`FormLayoutIn`). */
type FormLayoutSpec = FormLayoutOf<ViewContent>;

/**
 * A form: its fields' bindings (for `bindField()`, or `bind()` of `picoui/lit`), its state, its
 * submit.
 */
type FormHandle<F> = FormParts<F> & {
  /** The listener of the `<form>`'s `submit`; the `<form>` has the attribute `novalidate`. */
  readonly submit: (event: Event) => void;
  /**
   * The form's fields as picoui's, each by its type; without a layout, every one. The same node for
   * the same fields.
   */
  fields(layout?: FormLayoutSpec): Node;
};

/** What a form's content of the app's own gets. */
type FormContentProps<F> = {
  readonly form: FormHandle<F>;
  /** The values that are set already and have no field (a new record's parent). */
  readonly fixed: Readonly<Record<string, unknown>>;
};

/** The options of `openForm`: a form in a dialog. */
type OpenFormOptions<F> = Omit<FormOptions<F>, 'only'> & {
  title: string;
  subtitle?: string;
  /** The dialog's width: `medium` without it, room for a row of two fields. */
  width?: DialogWidth;
  /** The user may enlarge the dialog to the whole window. */
  maximizable?: boolean;
  /**
   * The fields in their order; an array of several is one row. Without it: every field that is
   * edited.
   */
  layout?: FormLayoutSpec;
  /** The form's content of the app's own, in place of the fields of `layout`. */
  content?: ViewComponent<FormContentProps<F>>;
  /** The text of the confirming button. */
  confirm?: string;
  /** Asks again for another one: the dialog's "Create another". */
  createAnother?: boolean;
  /** Fixed values, not shown (a new record's parent). */
  fixed?: Readonly<Record<string, unknown>>;
};
