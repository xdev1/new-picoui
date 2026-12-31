import type { DomainEntity } from 'domain-spec/reading';
import { checkRecord } from 'domain-spec/reading';
import type { FormEvent, ReactElement, ReactNode } from 'react';
import {
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import { Alert, Button, DialogForm, PageHeader, StatusView, useDialogs, useToasts } from 'picoui/react';

import type { FieldsForm } from '../form/fields-form.js';
import { createFieldsForm } from '../form/fields-form.js';
import { focusAfterSwitch } from '../form/focus.js';
import type { Failure } from '../form/form-core.js';
import { createFormCore } from '../form/form-core.js';
import type { Values } from '../form/places.js';
import { placesOf } from '../form/places.js';
import type { ViewTexts } from '../texts/texts.js';
import type { EntityFormProps } from './api.js';
import type { AnyData } from './data.js';
import { useQuery, useViewData, useViewTexts } from './data.js';
import { componentsOf } from './fields.js';
import type { AnyRecord, InnerForm, ShownForm } from './form-context.js';
import { FormContext, useIsDialogForm } from './form-context.js';
import { FormContent } from './form-tabs.js';
import { Icon } from './icon.js';
import { RouterContext } from './router-context.js';

export { EntityForm, failureText, useFormState };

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
 *       <field.board label={t('board')} show="name" />
 *     </>
 *   )}
 * </EntityForm>
 * ```
 */
function EntityForm<E extends DomainEntity>(props: EntityFormProps<E>): ReactElement | null {
  const { entity, id } = props;

  // Another record is another form. Untyped from here on: the record and the fields are the entity's.
  return <FormView key={`${entity.name}/${id ?? ''}`} {...props as unknown as AnyFormProps} />;
}

type AnyFormProps =
  & Omit<EntityFormProps<DomainEntity>, 'title' | 'include' | 'remove' | 'actions' | 'onCreated' | 'fixed' | 'children'>
  & {
    include?: Needs;
    fixed?: Values;
    title: (record: AnyRecord | undefined) => string;
    remove?: { readonly question?: (record: AnyRecord) => string; readonly onDone: () => void };
    actions?: (record: AnyRecord) => ReactNode;
    onCreated?: (record: AnyRecord) => void;
    children: (fields: object) => ReactNode;
  };

type Needs = Readonly<Record<string, readonly string[]>>;

const withNeed = (needs: Needs, relation: string, show: string): Needs =>
  needs[relation]?.includes(show) === true
    ? needs
    : { ...needs, [relation]: [...(needs[relation] ?? []), show].sort() };

/** The form while a record is edited or created. */
type Editing = { readonly form: FieldsForm; readonly record: AnyRecord | undefined };

function editingOf(data: AnyData, entity: DomainEntity, record: AnyRecord | undefined, fixed: Values): Editing {
  const kept = record === undefined ? Object.keys(fixed) : [...record.hidden, ...record.can.locked];
  const all = Object.entries(entity.fields as Readonly<Record<string, FieldLike>>);
  // Not checked: what no form can change.
  const skip = [...all.filter(([, field]) => field.computed || field.readOnly).map(([name]) => name), ...kept];
  const defaults = Object.fromEntries(
    all.filter(([, field]) => !field.computed && field.default !== undefined).map(([name, field]) => [
      name,
      field.default,
    ]),
  );

  const core = createFormCore({
    places: placesOf(entity.fields).filter(({ top, isReadOnly }) => !isReadOnly && !kept.includes(top)),
    start: record ?? fixed,
    isNew: record === undefined,
    defaults,
    check: (values) => checkRecord(data.domain, entity, values, { skip }),
  });

  return { form: createFieldsForm(entity.name, core, data), record };
}

type FieldLike = { readonly computed: boolean; readonly readOnly: boolean; readonly default?: unknown };

const noChanges = () => () => {};
const noValues: Values = {};
const noNeeds: Needs = {};

/** The parts of a form's state around its fields; not each typed letter. */
function useFormState(form: FieldsForm | undefined): {
  readonly isSubmitting: boolean;
  readonly failure: Failure | undefined;
} {
  const subscribe = form?.core.subscribe ?? noChanges;

  return {
    isSubmitting: useSyncExternalStore(subscribe, () => form?.core.submitting() ?? false),
    failure: useSyncExternalStore(subscribe, () => form?.core.failure()),
  };
}

const failureText = (texts: ViewTexts, failure: Failure): string =>
  failure === 'failed' ? texts.kit('failed') : texts.error(failure);

function FormView(props: AnyFormProps): ReactElement | null {
  const { entity, id, mode: given, include = noNeeds, fixed = noValues, title, onCreated, onCancel, children } = props;
  const { any: data, cache } = useViewData();
  const texts = useViewTexts();
  const toasts = useToasts();
  const askDiscard = useDiscardQuestion(texts);
  const inDialog = useIsDialogForm();
  const around = useContext(FormContext);
  const ownFormId = useId();
  const element = useRef<HTMLDivElement>(null);
  const isGone = useRef(false);

  // What the fields need of the related records is known once they are rendered: then it loads.
  const [needs, setNeeds] = useState<Needs>();
  const need = useCallback(
    (relation: string, show: string) => setNeeds((before = noNeeds) => withNeed(before, relation, show)),
    [],
  );

  useLayoutEffect(() => setNeeds((before = noNeeds) => before), []);

  const wanted = Object.entries(include).reduce(
    (all, [relation, names]) => names.reduce((each, name) => withNeed(each, relation, name), all),
    needs ?? noNeeds,
  );
  const loaded = useQuery(
    id === undefined || needs === undefined ? undefined : ['get', entity.name, id, wanted],
    async (data, signal) => (await data.get(entity, id ?? '', { include: wanted }, signal) ?? null) as AnyRecord | null,
  );

  // The one before stays while another field of a related record loads, and once it is deleted.
  const last = useRef<AnyRecord | null>(undefined);
  const isRemoving = useRef(false);

  if (loaded.data !== undefined && !isRemoving.current) {
    last.current = loaded.data;
  }

  const record = last.current ?? undefined;

  const [editing, setEditing] = useState(
    () => (id === undefined ? editingOf(data, entity, undefined, fixed) : undefined),
  );
  const [refusal, setRefusal] = useState<Failure>();
  const form = editing?.form;
  const { isSubmitting, failure } = useFormState(form);
  const mode = id === undefined ? 'create' : form === undefined ? 'view' : 'edit';
  const canEdit = given !== 'view' && record?.can.update === true
    && placesOf(entity.fields).some(({ isReadOnly }) => !isReadOnly);

  const saving = useRef<Promise<boolean>>(undefined);
  const discarded = useRef(false);
  const nested = useRef(new Set<InnerForm>());

  const nest = useCallback((inner: InnerForm) => {
    nested.current.add(inner);

    return () => void nested.current.delete(inner);
  }, []);

  const startAgain = () => setEditing(id === undefined ? editingOf(data, entity, undefined, fixed) : undefined);

  const startEdit = () => {
    if (record !== undefined && canEdit) {
      setRefusal(undefined);
      setEditing(editingOf(data, entity, record, noValues));
    }
  };

  const edit = async () => {
    for (const inner of nested.current) {
      if (!(await inner.giveUp())) {
        return;
      }
    }

    startEdit();
  };

  const hasChanges = () => form !== undefined && (saving.current !== undefined || form.core.changed());

  // What is being saved is no longer to be given up: it goes once that is done.
  const mayGo = async () => saving.current ?? (!hasChanges() || askDiscard());

  const write = async (): Promise<boolean> => {
    if (form === undefined) {
      return false;
    }

    const { core } = form;
    const values = core.values();
    const base = editing?.record;

    const outcome = await form.submit<unknown>(async () => {
      if (base === undefined) {
        return data.create(entity, { ...values, ...fixed } as never);
      }

      const changes = Object.fromEntries(core.changedNames().map((name) => [name, values[name]]));

      return Object.keys(changes).length === 0
        ? { ok: true, value: base }
        : data.update(entity, base.id as never, changes as never, { version: base.version });
    });

    if (!outcome.ok) {
      return false;
    }

    const saved = await withRelated(outcome.value as AnyRecord);

    toasts.success(texts.kit(base === undefined ? 'created' : 'saved', { title: title(saved) }));

    if (isGone.current) {
      return true;
    }

    // A dialog goes with its form.
    if (!inDialog) {
      startAgain();
    }

    if (base === undefined && onCreated !== undefined) {
      discarded.current = true;
      onCreated(saved);
    }

    return true;
  };

  // The answer to a change has no related records, which `title` and `onCreated` may read. It is saved in any case.
  const withRelated = async (saved: AnyRecord): Promise<AnyRecord> => {
    const found = Object.keys(wanted).length === 0
      ? undefined
      : await data.get(entity, saved.id, { include: wanted }).catch(() => undefined);

    return (found ?? { ...saved, related: {} }) as AnyRecord;
  };

  const save = () => {
    saving.current ??= write().finally(() => {
      saving.current = undefined;
    });

    return saving.current;
  };

  const cancel = async () => {
    if (!isSubmitting && await mayGo()) {
      if (id === undefined && onCancel !== undefined) {
        // The page that comes next does not ask for what is given up.
        discarded.current = true;
        onCancel();
      } else {
        startAgain();
      }
    }
  };

  const latest = useRef({ hasChanges, mayGo, startAgain });

  latest.current = { hasChanges: () => !discarded.current && hasChanges(), mayGo, startAgain };

  useLeaveGuard(form !== undefined && !inDialog, latest);

  useEffect(() => {
    isGone.current = false;

    return () => {
      isGone.current = true;
    };
  }, []);

  useEffect(() => () => form?.release(), [form]);

  // Its place may go when the form around it is edited (a tab that is only there while the record shows).
  useEffect(() =>
    around?.nest({
      giveUp: async () => {
        const isFree = await latest.current.mayGo();

        if (isFree && latest.current.hasChanges()) {
          latest.current.startAgain();
        }

        return isFree;
      },
    }), [around?.nest]);

  // Before the browser paints the record's values.
  useLayoutEffect(() => {
    if (inDialog && mode === 'view') {
      startEdit();
    }
  });

  const shown = useRef<string>(undefined);

  useEffect(() => {
    // The button that had the focus is gone; a new record's form is there to be filled in.
    if (element.current !== null && shown.current !== mode && (mode !== 'view' || shown.current === 'edit')) {
      focusAfterSwitch(element.current);
    }

    shown.current = mode;
  }, [mode]);

  const formId = inDialog ? undefined : ownFormId;
  const context: ShownForm = {
    texts,
    name: entity.name,
    entity,
    fields: entity.fields,
    mode,
    record,
    form,
    formId,
    need,
    nest,
    choices: (field, query, signal) =>
      data.choices(entity, field, {
        ...query,
        ...(id === undefined ? {} : { id }),
        values: { ...(editing?.record === undefined ? fixed : {}), ...form?.core.values() },
      }, signal),
    dependsOnValues: (field) => data.domain.choices[entity.name]?.[field] !== undefined,
  };

  const confirm = async () => {
    if (form === undefined) {
      return { ok: last.current === null } as const;
    }

    if (await save()) {
      return { ok: true } as const;
    }

    const failed = form.core.failure();

    return failed === undefined ? { ok: false } as const : { ok: false, error: failureText(texts, failed) } as const;
  };

  // There from the start: the dialog asks it.
  const placed = (content: ReactElement | null) =>
    inDialog ? <DialogForm confirm={confirm} dirty={hasChanges}>{content}</DialogForm> : content;

  if (id !== undefined && record === undefined) {
    if (last.current === null) {
      return placed(
        <StatusView kind="not-found" heading={texts.kit('notFoundTitle')} message={texts.kit('notFoundMessage')} />,
      );
    }

    if (loaded.error !== null) {
      return placed(
        <StatusView
          kind="error"
          heading={texts.kit('loadFailed')}
          message=""
          actionLabel={texts.kit('tryAgain')}
          onAction={() => void cache.refresh()}
        />,
      );
    }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void save();
  };

  const message = form === undefined ? refusal : failure;
  const isLoading = id !== undefined && record === undefined;

  return placed(
    <div ref={element} className="app-kit__entity-form" hidden={isLoading}>
      {!inDialog && !isLoading && (
        <PageHeader
          className="app-kit__entity-head"
          heading={title(record)}
          actions={form === undefined
            ? (
              <ViewButtons
                {...props}
                record={record}
                texts={texts}
                edit={canEdit ? () => void edit() : undefined}
                removing={isRemoving}
                refuse={setRefusal}
              />
            )
            : <FormButtons texts={texts} formId={formId} isSubmitting={isSubmitting} cancel={() => void cancel()} />}
        />
      )}
      {form !== undefined && (inDialog
        ? <span ref={form.attach} hidden />
        : <form ref={form.attach} id={formId} hidden noValidate onSubmit={submit} />)}
      {!inDialog && message !== undefined && <Alert tone="danger">{failureText(texts, message)}</Alert>}
      <div className="app-kit__entity-content" inert={isSubmitting}>
        <FormContext value={context}>
          <FormContent>{children(componentsOf(entity.fields))}</FormContent>
        </FormContext>
      </div>
    </div>,
  );
}

function useDiscardQuestion(texts: ViewTexts): () => Promise<boolean> {
  const dialogs = useDialogs();

  return async () => {
    const { canceled } = await dialogs.confirm({
      title: texts.kit('discardQuestion'),
      buttons: { confirm: texts.kit('discard'), cancel: texts.kit('keepEditing') },
    });

    return !canceled;
  };
}

type Leaving = { hasChanges(): boolean; mayGo(): Promise<boolean>; startAgain(): void };

// While a form is edited, its page is not left with changes in it, unless the user says so: by the router, else only the
// browser's own question before the page is closed.
function useLeaveGuard(isEditing: boolean, latest: { readonly current: Leaving }): void {
  const router = useContext(RouterContext);

  useEffect(() => {
    if (!isEditing) {
      return;
    }

    if (router !== undefined) {
      return router.guard({
        isNeeded: () => latest.current.hasChanges(),
        ask: () => latest.current.mayGo(),
        discard: () => latest.current.startAgain(),
      });
    }

    const ask = (event: BeforeUnloadEvent) => {
      if (latest.current.hasChanges()) {
        event.preventDefault();
      }
    };

    window.addEventListener('beforeunload', ask);

    return () => window.removeEventListener('beforeunload', ask);
  }, [isEditing, router, latest]);
}

type FormButtonsProps = { texts: ViewTexts; formId: string | undefined; isSubmitting: boolean; cancel: () => void };

const FormButtons = ({ texts, formId, isSubmitting, cancel }: FormButtonsProps) => (
  <>
    <Button type="button" size="small" disabled={isSubmitting} onClick={cancel}>{texts.kit('cancel')}</Button>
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

type ViewButtonsProps = Pick<AnyFormProps, 'entity' | 'actions' | 'remove' | 'title'> & {
  record: AnyRecord | undefined;
  texts: ViewTexts;
  edit: (() => void) | undefined;
  removing: { current: boolean };
  refuse: (failure: Failure | undefined) => void;
};

function ViewButtons(props: ViewButtonsProps): ReactElement | null {
  const { entity, actions, remove, title, record, texts, edit, removing, refuse } = props;
  const { data } = useViewData();
  const dialogs = useDialogs();
  const toasts = useToasts();

  if (record === undefined) {
    return null;
  }

  const removeRecord = async () => {
    refuse(undefined);

    const { canceled } = await dialogs.confirm({
      title: remove?.question?.(record) ?? texts.kit('deleteQuestion', { title: title(record) }),
      content: texts.kit('deleteNote'),
      buttons: { confirm: texts.kit('delete'), cancel: texts.kit('cancel') },
      critical: true,
    });

    if (canceled) {
      return;
    }

    removing.current = true;

    try {
      const result = await data.remove(entity, [record.id as never]);

      if (result.ok) {
        toasts.success(texts.kit('deleted', { count: 1 }));
        remove?.onDone();

        return;
      }

      refuse(result.error);
    } catch (error) {
      console.error(error);
      refuse('failed');
    }

    removing.current = false;
  };

  return (
    <>
      {actions?.(record)}
      {remove !== undefined && record.can.remove && (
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
      {edit !== undefined && (
        <Button data-edit="" type="button" variant="primary" size="small" onClick={edit}>
          <Icon name="edit" />
          {texts.kit('edit')}
        </Button>
      )}
    </>
  );
}
