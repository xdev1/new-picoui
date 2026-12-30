import type { AnyEntity } from 'domain-spec';
import type { FormEvent, ReactElement, ReactNode } from 'react';
import { isValidElement, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

import { Alert, Button, DialogForm, PageHeader, StatusView } from 'picoui/react';

import type { EntityFormOptions } from '../../record/entity-form.js';
import { createEntityForm } from '../../record/entity-form.js';
import { focusAfterSwitch } from '../../record/entity-record.js';
import { isAllowed } from '../../shared/view-kit.js';
import { actionLabel } from '../../texts/labels.js';
import type { EntityFormProps } from '../api/index.js';
import { useWatch } from '../data/queries.js';
import { Icon } from '../shared/icons.js';
import { useViewKit } from '../shared/use-view-kit.js';
import { fieldsOf } from './entity-fields.js';
import type { ShownForm } from './form-context.js';
import { FormContext, useIsDialogForm } from './form-context.js';
import { FieldLayout, FormTabs } from './form-tabs.js';

export { EntityForm };

/**
 * A record that is shown and edited in one place, with the same fields; without an `id`, a new one. It loads and saves
 * the record itself, and has the buttons in its head: "Edit" and "Delete", or "Cancel" and "Save".
 *
 * In the content of a dialog (`dialogs.form()`) the record is edited from the start, and the dialog has the title and the
 * buttons.
 *
 * ```tsx
 * <EntityForm entity={meeting} id={id} title={(each) => each?.title ?? 'New meeting'}>
 *   {(field) => (
 *     <>
 *       <field.title label={t('title')} />
 *       <field.start label={t('start')} />
 *     </>
 *   )}
 * </EntityForm>
 * ```
 */
function EntityForm<E extends AnyEntity>(props: EntityFormProps<E>): ReactElement | null {
  // Untyped from here on: the record and the fields are the entity's.
  return <FormView {...props as unknown as EntityFormProps<AnyEntity>} />;
}

function FormView(props: EntityFormProps<AnyEntity>): ReactElement | null {
  const { entity, id, mode: given, fixed, onCreated, onCancel, children } = props;
  const inDialog = useIsDialogForm();
  const options: EntityFormOptions = {
    entity,
    id,
    viewOnly: given === 'view',
    fixed: fixed as EntityFormOptions['fixed'],
    inDialog,
    // The kit's records are untyped, the app's the entity's.
    onCreated: onCreated as EntityFormOptions['onCreated'],
    onCancel,
  };
  const kit = useViewKit();
  const ownFormId = useId();
  const [model] = useState(() => createEntityForm(kit, options));
  const element = useRef<HTMLDivElement>(null);

  model.update(kit, options);

  const state = useWatch(model);
  const { mode } = state;
  const shown = useRef(mode);

  useEffect(() => {
    const isForm = mode === 'create' || mode === 'edit';

    // The button that had the focus is gone; a new record's form is there to be filled in.
    if (
      element.current !== null
      && (mode === 'create' || (shown.current !== mode && (isForm || shown.current === 'edit')))
    ) {
      focusAfterSwitch(element.current);
    }

    shown.current = mode;
  }, [mode]);

  // Before the browser paints the record's values.
  useLayoutEffect(() => {
    if (inDialog && mode === 'view') {
      model.edit();
    }
  }, [inDialog, mode, model]);

  useEffect(() => model.release, [model]);

  // Its place may go when the form around it is edited (a tab that is only there while the record shows).
  const around = useContext(FormContext)?.model;

  useEffect(() => around?.nest(model), [around, model]);

  // There from the start: the dialog asks it.
  const placed = (content: ReactElement | null) =>
    inDialog ? <DialogForm confirm={confirm} dirty={model.changed}>{content}</DialogForm> : content;

  const confirm = () => (mode === 'create' || mode === 'edit' ? model.save() : { ok: mode !== 'pending' });

  if (state.mode === 'pending') {
    return placed(null);
  }

  if (state.mode === 'missing') {
    return placed(
      <StatusView
        kind="not-found"
        heading={kit.texts.kit('notFoundTitle')}
        message={kit.texts.kit('notFoundMessage')}
      />,
    );
  }

  const formId = inDialog ? undefined : ownFormId;
  const context: ShownForm = { kit, entity, model, state, formId };
  const isForm = state.mode !== 'view';
  const content = children(fieldsOf(entity) as never);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void model.save();
  };

  return placed(
    <div ref={element} className="app-kit__entity-form">
      {!inDialog && (
        <PageHeader
          className="app-kit__entity-head"
          heading={props.title(state.record as never)}
          actions={isForm
            ? <FormButtons context={context} />
            : <ViewButtons context={context} {...props} />}
        />
      )}
      {isForm && (inDialog
        ? <span ref={state.form.attach} hidden />
        : <form ref={state.form.attach} id={formId} hidden noValidate onSubmit={submit} />)}
      {isForm && !inDialog && state.formError !== undefined && <Alert tone="danger">{state.formError}</Alert>}
      <div className="app-kit__entity-content" inert={isForm && state.submitting}>
        <FormContext value={context}>
          {hasTabs(content) ? content : <FieldLayout>{content}</FieldLayout>}
        </FormContext>
      </div>
    </div>,
  );
}

// Each tab has a layout of its own, around which there is none.
const hasTabs = (content: ReactNode) => isValidElement(content) && content.type === FormTabs;

type ButtonsProps = { context: ShownForm };

function FormButtons({ context: { kit: { texts }, model, state, formId } }: ButtonsProps): ReactElement {
  const isSubmitting = state.mode !== 'view' && state.submitting;

  return (
    <>
      <Button type="button" size="small" disabled={isSubmitting} onClick={() => void model.cancel()}>
        {texts.kit('cancel')}
      </Button>
      <Button
        {...(formId === undefined ? {} : { form: formId })}
        variant="primary"
        size="small"
        aria-disabled={isSubmitting}
      >
        {texts.kit('save')}
      </Button>
    </>
  );
}

type ViewButtonsProps = ButtonsProps & Pick<EntityFormProps<AnyEntity>, 'actions' | 'remove' | 'title'>;

function ViewButtons({ context, actions = [], remove, title }: ViewButtonsProps): ReactElement | null {
  const { kit: { flows, texts }, entity, model, state } = context;

  if (state.mode !== 'view') {
    return null;
  }

  const { record, editable } = state;

  const removeRecord = async () => {
    const question = remove?.question?.(record as never)
      ?? texts.kit('deleteQuestion', { title: title(record as never) });

    if (await flows.remove(entity, [record], question)) {
      remove?.onDone();
    }
  };

  return (
    <>
      {actions.filter((action) => isAllowed(action, record)).map((action) => (
        <Button
          key={action.name}
          type="button"
          size="small"
          onClick={() => void flows.run(action, [record])}
        >
          {actionLabel(texts, action)}
        </Button>
      ))}
      {remove !== undefined && record.can['remove'] !== false && (
        <Button
          type="button"
          size="small"
          danger
          onClick={() => void removeRecord()}
        >
          <Icon name="remove" />
          {texts.kit('delete')}
        </Button>
      )}
      {editable && (
        <Button data-edit="" type="button" variant="primary" size="small" onClick={model.edit}>
          <Icon name="edit" />
          {texts.kit('edit')}
        </Button>
      )}
    </>
  );
}
