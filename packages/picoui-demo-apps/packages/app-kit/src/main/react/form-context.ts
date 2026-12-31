import type { DomainEntity, Fields } from 'domain-spec/reading';
import { createContext, useContext } from 'react';

import { useInFormDialog } from 'picoui/react/internal';

import type { FieldsForm } from '../form/fields-form.js';
import type { ViewTexts } from '../texts/texts.js';

export type { AnyRecord, InnerForm, ShownForm };
export { FormContext, useFormContext, useIsDialogForm };

type AnyRecord = Readonly<Record<string, unknown>> & {
  readonly id: string;
  readonly version: string;
  readonly hidden: readonly string[];
  readonly related: Readonly<Record<string, unknown>>;
  readonly can: Readonly<Record<string, unknown>> & {
    readonly update: boolean;
    readonly remove: boolean;
    readonly locked: readonly string[];
  };
};

/** A form in the content of another one, which goes when that one is edited. */
type InnerForm = {
  /** Gives it up, with changes after a question; `false`: the user keeps it. */
  giveUp(): Promise<boolean>;
};

/** What the fields and the tabs in a form's content need of it. */
type ShownForm = {
  readonly texts: ViewTexts;
  /** What the errors call it. */
  readonly name: string;
  /** None: an action's parameters. */
  readonly entity: DomainEntity | undefined;
  readonly fields: Fields;
  readonly mode: 'create' | 'view' | 'edit';
  /** The saved record; none while it loads and while one is created. */
  readonly record: AnyRecord | undefined;
  /** While it is created or edited. */
  readonly form: FieldsForm | undefined;
  /** The id of the `<form>` beside the content; none in a dialog, whose own is around it. */
  readonly formId: string | undefined;
  /** The records a relation may point to. */
  choices(
    field: string,
    query: { readonly show: readonly string[]; readonly search: string; readonly page: object },
    signal: AbortSignal,
  ): Promise<{ readonly records: readonly object[] }>;
  /** Whether these records depend on the form's other values. */
  dependsOnValues(field: string): boolean;
  /** A field shows this one of the related record. */
  need(relation: string, show: string): void;
  nest(inner: InnerForm): () => void;
};

const FormContext = /* @__PURE__ */ createContext<ShownForm | undefined>(undefined);

/** The form around; `what` is named in the error outside of one. */
function useFormContext(what: string): ShownForm {
  const context = useContext(FormContext);

  if (context === undefined) {
    throw new Error(`app-kit: ${what} is only in the content of a form.`);
  }

  return context;
}

/** Whether a form is the one of the dialog it is in, not one in another form's content. */
function useIsDialogForm(): boolean {
  const isNested = useContext(FormContext) !== undefined;

  return useInFormDialog() && !isNested;
}
