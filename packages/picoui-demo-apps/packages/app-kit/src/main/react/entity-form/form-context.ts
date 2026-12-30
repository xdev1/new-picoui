import type { AnyEntity } from 'domain-spec';
import type { ReactNode } from 'react';
import { createContext, useContext } from 'react';

import type { EntityFormModel, EntityFormState } from '../../record/entity-form.js';
import type { ViewKit } from '../../shared/view-kit.js';

export type { ShownForm };
export { FormContext, useFormContext };

/** What the fields and the tabs in a form's content need of it. */
type ShownForm = {
  readonly kit: ViewKit<ReactNode>;
  readonly entity: AnyEntity;
  readonly model: EntityFormModel<ReactNode>;
  readonly state: Exclude<EntityFormState, { readonly mode: 'pending' | 'missing' }>;
  /** The id of the `<form>` beside the content. */
  readonly formId: string;
};

const FormContext = createContext<ShownForm | undefined>(undefined);

/** The form around; `what` is named in the error outside of one. */
function useFormContext(what: string): ShownForm {
  const context = useContext(FormContext);

  if (context === undefined) {
    throw new Error(`app-kit: ${what} is only in the content of an EntityForm.`);
  }

  return context;
}
