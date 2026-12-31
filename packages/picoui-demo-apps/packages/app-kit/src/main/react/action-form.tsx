import type { AnyEntity, DomainEntity, Fields } from 'domain-spec/reading';
import { checkFields, targetOf } from 'domain-spec/reading';
import type { ReactElement, ReactNode } from 'react';
import { useEffect, useState } from 'react';

import { DialogForm } from 'picoui/react';

import type { FieldsForm } from '../form/fields-form.js';
import { createFieldsForm } from '../form/fields-form.js';
import { createFormCore } from '../form/form-core.js';
import type { Values } from '../form/places.js';
import { placesOf } from '../form/places.js';
import type { ActionFormProps } from './api.js';
import { useViewData, useViewTexts } from './data.js';
import { failureText, useFormState } from './entity-form.js';
import { componentsOf } from './fields.js';
import type { ShownForm } from './form-context.js';
import { FormContext } from './form-context.js';
import { FormContent } from './form-tabs.js';
import { WithToday } from './with-today.js';

export { ActionForm };

/**
 * An action's parameters in the content of a dialog, whose main button carries it out. An action without any needs no
 * form: `data.run(markHeld, id)`.
 *
 * ```tsx
 * dialogs.form({
 *   title: t('cancelMeeting'),
 *   content: <ActionForm action={cancel} id={id}>{(field) => <field.reason label={t('reason')} />}</ActionForm>,
 * });
 * ```
 */
function ActionForm<E extends AnyEntity, X extends string, P extends Fields>(
  props: ActionFormProps<E, X, P>,
): ReactElement {
  // Untyped from here on: the parameters are the action's.
  return <WithToday>{(today) => <ActionView {...props as unknown as AnyActionFormProps} today={today} />}</WithToday>;
}

function ActionView(
  { action, id, start, children, today }: AnyActionFormProps & { today: Temporal.PlainDate },
): ReactElement {
  const { data, any } = useViewData();
  const texts = useViewTexts();
  const [form] = useState((): FieldsForm => {
    const core = createFormCore({
      places: placesOf(action.params).filter(({ isReadOnly }) => !isReadOnly),
      start: start ?? {},
      isNew: true,
      today,
      check: (values) => checkFields(action.params, values),
    });

    return createFieldsForm(action.name, core, any);
  });
  const { isSubmitting } = useFormState(form);

  useEffect(() => () => form.release(), [form]);

  const context: ShownForm = {
    texts,
    name: action.name,
    entity: undefined,
    fields: action.params,
    mode: 'create',
    record: undefined,
    form,
    formId: undefined,
    need: () => {},
    nest: () => () => {},
    choices: (field, { show, search, page }, signal) => {
      const target = any.domain.model.entities[targetOf(action.params[field]) ?? ''] as DomainEntity;
      const [name = ''] = show;

      return any.find(
        target,
        { where: search === '' ? {} : { [name]: { contains: search } }, sort: name, page },
        signal,
      );
    },
    dependsOnValues: () => false,
  };

  const confirm = async () => {
    const { ok } = await form.submit(() => {
      const params = Object.entries(form.core.values()).filter(([, value]) => value !== undefined);

      return data.run(action as never, id as never, Object.fromEntries(params) as never);
    });
    const failure = form.core.failure();

    return ok || failure === undefined ? { ok } : { ok, error: failureText(texts, failure) };
  };

  return (
    <DialogForm confirm={confirm} dirty={form.core.changed}>
      <div className="app-kit__entity-form">
        <span ref={form.attach} hidden />
        <div className="app-kit__entity-content" inert={isSubmitting}>
          <FormContext value={context}>
            <FormContent>{children(componentsOf(action.params))}</FormContent>
          </FormContext>
        </div>
      </div>
    </DialogForm>
  );
}

type AnyActionFormProps = {
  action: { readonly name: string; readonly params: Fields };
  id: string;
  start?: Values;
  children: (fields: object) => ReactNode;
};
