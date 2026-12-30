import type { AnyEntity } from 'domain-spec';
import { editableKeys, editedKeys } from 'domain-spec/reading';

import type { DataState, Watch } from '../data/data-cache.js';
import { recordQuery } from '../data/queries.js';
import type { FormModel, FormState } from '../form/form.js';
import type { AnyRecord, ViewKit } from '../shared/view-kit.js';
import { createKept, createSwitch } from '../shared/watching.js';

export type { EntityFormMode, EntityFormModel, EntityFormOptions, EntityFormState };
export { createEntityForm, isInput };

type EntityFormMode = 'create' | 'view' | 'edit';

/** Which record a form shows, and what the app does after it. */
type EntityFormOptions = {
  readonly entity: AnyEntity;
  /** The record; without it, a new one is created. */
  readonly id?: string | undefined;
  /** Only shown, never edited. */
  readonly fixed?: boolean;
  /** A new record was created. */
  readonly onCreated?: ((record: AnyRecord) => void) | undefined;
  /** A new record was given up. */
  readonly onCancel?: (() => void) | undefined;
};

/** The form as it is rendered; the same object while nothing of it changed (what is typed is the fields' matter). */
type EntityFormState =
  | { readonly mode: 'pending' }
  | { readonly mode: 'missing' }
  | { readonly mode: 'view'; readonly record: AnyRecord; readonly editable: boolean }
  | {
    readonly mode: 'create' | 'edit';
    /** The saved record; none while one is created. */
    readonly record: AnyRecord | undefined;
    readonly form: FormModel;
    readonly submitting: boolean;
    /** The form's message (the backend's). */
    readonly formError: string | undefined;
  };

/** A record that is shown and edited in one place, or a new one; it changes by itself when its record does. */
type EntityFormModel<C> = Watch<EntityFormState> & {
  /** Another record (its form is given up), or a kit with other parts: with each render is fine. Tells no one. */
  update(kit: ViewKit<C>, options: EntityFormOptions): void;
  /** A field of these is on the page; gives the function that ends it. */
  place(path: string): () => void;
  edit(): void;
  /** Checks and saves; done, the record shows again, or the app goes on (`onCreated`). */
  save(): Promise<void>;
  /** Gives the form up; with changes it asks first. */
  cancel(): Promise<void>;
};

const pending = { mode: 'pending' } as const;
const missing = { mode: 'missing' } as const;

const nothing: Watch<DataState<unknown>> = {
  state: () => ({ data: undefined, isPending: true, error: null }),
  subscribe: () => () => {},
};

const noForm: Watch<FormState | undefined> = { state: () => undefined, subscribe: () => () => {} };

/** Whether a field has an input while its record is created or edited; the others are values. */
function isInput(entity: AnyEntity, mode: 'create' | 'edit', path: string): boolean {
  const keys = mode === 'create' ? editedKeys(entity.fields) : editableKeys(entity);

  return keys.includes(path.split('.')[0] ?? '');
}

/**
 * A record's form: it shows the record, edits it in its place and saves it like the dialog of "Edit", or creates one.
 * Which of the entity's fields are on the page, the app's content says.
 */
function createEntityForm<C>(kit: ViewKit<C>, options: EntityFormOptions): EntityFormModel<C> {
  const loaded = createSwitch<DataState<unknown>>(nothing);
  const formState = createSwitch<FormState | undefined>(noForm);
  const listeners = new Set<() => void>();
  const placed: string[] = [];
  const keepState = createKept<EntityFormState>();

  let current = { kit, options };
  let form: FormModel | undefined;
  let saving: Promise<boolean> | undefined;
  let unguard: (() => void) | undefined;

  const hasChanges = () => form !== undefined && (saving !== undefined || form.changed());

  // While the form is shown, its page is not left with changes in it, unless the user says so.
  const guard = () => {
    if (form !== undefined && listeners.size > 0) {
      unguard ??= current.kit.router.guard({
        isNeeded: hasChanges,
        // What is being saved is no longer to be given up: it goes once that is done.
        ask: () => saving ?? current.kit.flows.askDiscard(),
        discard: () => show(undefined),
      });
    } else {
      unguard?.();
      unguard = undefined;
    }
  };

  const setForm = (next: FormModel | undefined) => {
    form?.release();
    form = next;
    formState.to([next], () => next ?? noForm);
    guard();
  };

  const show = (next: FormModel | undefined) => {
    setForm(next);
    listeners.forEach((listener) => listener());
  };

  let created: AnyRecord | undefined;

  const newForm = () =>
    current.kit.flows.createForm(current.options.entity, (record) => {
      created = record;
    }).form;

  const update = (nextKit: ViewKit<C>, nextOptions: EntityFormOptions) => {
    const { cache, data } = nextKit;
    const { entity, id } = nextOptions;
    const isOther = entity !== current.options.entity || id !== current.options.id;

    current = { kit: nextKit, options: nextOptions };

    if (isOther) {
      setForm(id === undefined ? newForm() : undefined);
    }

    loaded.to(
      [cache, data, entity, id],
      () => (id === undefined ? nothing : cache.watch(recordQuery(data, entity, id))),
    );
  };

  update(kit, options);

  if (options.id === undefined) {
    setForm(newForm());
  }

  // A message the user cannot see: the app's content leaves its field out.
  const reportLost = ({ core }: FormModel) => {
    const isPlaced = (path: string) => placed.includes(path);
    const lost = core.leaves.filter(({ path }) => core.asked(path) && !isPlaced(path) && core.message(path));

    if (lost.length > 0) {
      const { name } = current.options.entity;

      console.error(
        `app-kit: the form of "${name}" cannot be saved, as it does not show: ${lost.map(({ path }) => path).join()}`,
      );
    }
  };

  return {
    update,
    state: () => {
      const { kit: { texts }, options: { entity, id, fixed = false } } = current;
      const { data, isPending } = loaded.state();
      const record = data as AnyRecord | undefined;

      if (form !== undefined) {
        const shown = form;

        shown.setTexts(texts);

        const { submitting, formError } = shown.state();

        return keepState([texts, shown, record, submitting, formError], () => ({
          mode: id === undefined ? 'create' : 'edit',
          record,
          form: shown,
          submitting,
          formError,
        }));
      }

      if (record === undefined) {
        return isPending ? pending : missing;
      }

      return keepState([texts, entity, record, fixed], () => ({
        mode: 'view',
        record,
        editable: !fixed && isEditable(entity, record),
      }));
    },
    subscribe: (listener) => {
      const ends = [loaded.subscribe(listener), formState.subscribe(listener)];

      listeners.add(listener);
      guard();

      return () => {
        ends.forEach((end) => end());
        listeners.delete(listener);
        guard();
      };
    },
    place: (path) => {
      placed.push(path);

      return () => {
        placed.splice(placed.indexOf(path), 1);
      };
    },
    edit: () => {
      const { kit: { flows }, options: { entity, fixed } } = current;
      const record = loaded.state().data as AnyRecord | undefined;

      if (record !== undefined && form === undefined && fixed !== true && isEditable(entity, record)) {
        show(flows.editForm(entity, record, editableKeys(entity)).form);
      }
    },
    save: async () => {
      const saved = form;

      if (saved === undefined || saving !== undefined) {
        return;
      }

      const isDone = saved.requestSubmit().then(({ ok }) => ok);

      saving = isDone;

      const ok = await isDone.finally(() => {
        saving = undefined;
      });

      if (!ok) {
        reportLost(saved);
        // Once the form has rendered: it takes no focus while it is saved.
        requestAnimationFrame(saved.focusInvalid);
      } else if (saved === form) {
        // Else it is another record's place by now.
        const { id, onCreated } = current.options;
        const record = created;

        created = undefined;
        // Without a place to go to: the next new one.
        show(id === undefined && onCreated === undefined ? newForm() : undefined);

        if (id === undefined && record !== undefined) {
          onCreated?.(record);
        }
      }
    },
    cancel: async () => {
      const given = form;

      if (given === undefined || given.core.submitting()) {
        return;
      }

      if ((!hasChanges() || await current.kit.flows.askDiscard()) && given === form) {
        const { id, onCancel } = current.options;

        show(id === undefined && onCancel === undefined ? newForm() : undefined);

        if (id === undefined) {
          onCancel?.();
        }
      }
    },
  };
}

const isEditable = (entity: AnyEntity, record: AnyRecord) =>
  record.can['edit'] !== false && editableKeys(entity).length > 0;
