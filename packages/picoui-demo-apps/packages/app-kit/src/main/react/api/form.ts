import type { ComponentType, FormEvent, ReactNode } from 'react';

import type { DialogWidth } from 'picoui/react';

import type { SubmitOutcome } from '../../form/form.js';
import type {
  FieldBindingOf,
  FieldsOf,
  FormBindings,
  FormParts,
  FormSettings,
  FormSource,
} from '../../form/typed-form.js';
import type { FormItemOf, FormLayoutOf } from '../../shared/views.js';

export type {
  FieldBindingOf,
  FieldsOf,
  FormBindings,
  FormContentProps,
  FormItemSpec,
  FormLayoutSpec,
  FormProps,
  FormSource,
  OpenFormOptions,
  SubmitOutcome,
  UseFormOptions,
  UseFormResult,
};

/** The options of `useForm`. */
type UseFormOptions<F> = FormSettings<F>;

/** The props of the `<form>` (`<form {...form}>`). */
type FormProps = {
  readonly noValidate: true;
  readonly onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  readonly ref: (element: HTMLFormElement | null) => void;
};

/** What `useForm` gives. */
type UseFormResult<F> = FormParts<F> & {
  /** The props of a `<form>` of the app's. */
  readonly form: FormProps;
  /** The content of a form dialog (`dialogs.form`): picoui's `DialogForm`, bound to the form. */
  readonly DialogForm: ComponentType<{ children?: ReactNode }>;
};

/** A field of a form's layout: its name, or its name and what the app shows for it (`render`, with its binding). */
type FormItemSpec = FormItemOf<ReactNode>;

/** A form's fields in their order; an array of several is one row, with sections and tabs (`FormLayoutIn`). */
type FormLayoutSpec = FormLayoutOf<ReactNode>;

/** The props of a form's content of the app's own. */
type FormContentProps<F> = {
  /** The form: its fields' bindings (`form.field.title`), also for the kit's `FormFields`. */
  readonly form: UseFormResult<F>;
  /** The values that are set already and have no field (a new record's parent). */
  readonly fixed: Readonly<Record<string, unknown>>;
};

/** The options of `openForm`: a form in a dialog. */
type OpenFormOptions<F> = Omit<UseFormOptions<F>, 'only'> & {
  title: string;
  subtitle?: string;
  /** The dialog's width: `medium` without it, room for a row of two fields. */
  width?: DialogWidth;
  /** The user may enlarge the dialog to the whole window. */
  maximizable?: boolean;
  /** The fields in their order; an array of several is one row. Without it: every field that is edited. */
  layout?: FormLayoutSpec;
  /** The form's content of the app's own, in place of the fields of `layout`. */
  content?: ComponentType<FormContentProps<F>>;
  /** The text of the confirming button. */
  confirm?: string;
  /** Asks again for another one: the dialog's "Create another". */
  createAnother?: boolean;
  /** Fixed values, not shown (a new record's parent). */
  fixed?: Readonly<Record<string, unknown>>;
};
