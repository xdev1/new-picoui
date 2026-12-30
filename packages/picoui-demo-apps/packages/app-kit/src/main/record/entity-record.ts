import type { AnyEntity } from 'domain-spec';
import { editableKeys, fieldPaths } from 'domain-spec/reading';

import type { DataState, Watch } from '../data/data-cache.js';
import { recordQuery } from '../data/queries.js';
import type { FormModel, FormState } from '../form/form.js';
import type { PreparedForm } from '../form/open-form.js';
import type { EntityRecordIn } from '../shared/typed-views.js';
import type { AnyRecord, ShownField, ViewKit } from '../shared/view-kit.js';
import { isViews, shownFields } from '../shared/view-kit.js';
import type { FieldViewOf, FormItemOf, FormLayoutOf, RecordLayoutOf } from '../shared/views.js';
import { itemsOf, pathOfView } from '../shared/views.js';
import { createKept, createSwitch } from '../shared/watching.js';
import type { RecordPart } from './placed-fields.js';
import { recordPartsOf } from './placed-fields.js';

export type { EntityRecordModel, EntityRecordOptions, EntityRecordState, FormEntry };
export { createEntityRecord, focusAfterSwitch, isSwitch, recordOptionsOf };

/** Which record a part of a view shows, and what of it: `C` is what is rendered. */
type EntityRecordOptions<C> = {
  entity: AnyEntity;
  id: string;
  /** Its fields in their order, in rows and sections; without them, as its module describes it. */
  fields?: RecordLayoutOf<C> | undefined;
  /** What it shows, where that is not what its form has (a record's page, whose heading is the title). */
  shown?: RecordLayoutOf<C>;
};

/** An entry while the record is edited: a field of the form, or what does not change there, still as a value. */
type FormEntry<C> =
  | { readonly kind: 'input'; readonly key: string; readonly item: FormItemOf<C> }
  | { readonly kind: 'value'; readonly key: string; readonly field: ShownField<C> };

/** What the form shows: the fields of the view, each at its place; or the app's own content. */
type FormParts<C> =
  | { readonly kind: 'fields'; readonly fields: readonly RecordPart<FormEntry<C>>[] }
  | { readonly kind: 'own'; readonly content: C };

/** The tabs the user opened, by their part (see `openTabOf()`). */
type OpenTabs = ReadonlyMap<string, string>;

/** The record as it is rendered; the same object while nothing of it changed. */
type EntityRecordState<C> =
  | { readonly kind: 'pending' }
  | { readonly kind: 'missing' }
  /** Its fields; `editable`: with "Edit". */
  | {
    readonly kind: 'fields';
    readonly fields: readonly RecordPart<ShownField<C>>[];
    readonly openTabs: OpenTabs;
    readonly editable: boolean;
  }
  /** Its form, with "Save" and "Cancel". */
  | {
    readonly kind: 'form';
    readonly form: FormModel;
    readonly parts: FormParts<C>;
    readonly openTabs: OpenTabs;
    readonly submitting: boolean;
    /** The form's message (the backend's). */
    readonly formError: string | undefined;
  };

/** A record that is shown and edited in one place; it changes by itself when its record does. */
type EntityRecordModel<C> = Watch<EntityRecordState<C>> & {
  /**
   * Another record (its form is given up), or a kit with other parts: with each render is fine. Tells no one: who calls
   * it reads the state.
   */
  update(kit: ViewKit<C>, options: EntityRecordOptions<C>): void;
  /** Opens a tab among the fields: its part's key and its own. It stays open when the form takes their place. */
  openTab(part: string, tab: string): void;
  /** Shows the form in place of the fields. */
  edit(): void;
  /** Checks and saves; done, the fields show again. */
  save(): Promise<void>;
  /** Shows the fields again; with changes it asks first. */
  cancel(): Promise<void>;
};

const pending = { kind: 'pending' } as const;
const missing = { kind: 'missing' } as const;

const loading: Watch<DataState<unknown>> = {
  state: () => ({ data: undefined, isPending: true, error: null }),
  subscribe: () => () => {},
};

const noForm: Watch<FormState | undefined> = { state: () => undefined, subscribe: () => () => {} };

/** The record as an app writes it, as the kit reads it. */
const recordOptionsOf = <E extends AnyEntity, C>(options: EntityRecordIn<E, C>): EntityRecordOptions<C> =>
  // Untyped from here on: the paths are the entity's.
  options as unknown as EntityRecordOptions<C>;

/**
 * A record in a view of the app's own: its fields, and in their place its form. The form is that of "Edit", saved the
 * same way, with the backend's messages on its fields.
 */
function createEntityRecord<C>(kit: ViewKit<C>, options: EntityRecordOptions<C>): EntityRecordModel<C> {
  const loaded = createSwitch<DataState<unknown>>(loading);
  const formState = createSwitch<FormState | undefined>(noForm);
  const listeners = new Set<() => void>();
  const keepState = createKept<EntityRecordState<C>>();
  const keepParts = createKept<FormParts<C>>();

  let current = { kit, options };
  let editing: PreparedForm<C> | undefined;
  let openTabs: OpenTabs = new Map();
  let saving: Promise<boolean> | undefined;
  let unguard: (() => void) | undefined;

  const hasChanges = () => editing !== undefined && (saving !== undefined || editing.form.changed());

  // While the form is shown, its page is not left with changes in it, unless the user says so.
  const guard = () => {
    const isShown = editing !== undefined && listeners.size > 0;

    if (isShown) {
      unguard ??= current.kit.router.guard({
        isNeeded: hasChanges,
        // What is being saved is no longer to be given up: it goes once that is done.
        ask: () => saving ?? current.kit.flows.askDiscard(),
        discard: () => showNow(undefined),
      });
    } else {
      unguard?.();
      unguard = undefined;
    }
  };

  const setEditing = (next: PreparedForm<C> | undefined) => {
    editing?.form.release();
    editing = next;
    formState.to([next], () => next?.form ?? noForm);
    guard();
  };

  const tell = () => listeners.forEach((listener) => listener());

  const showNow = (next: PreparedForm<C> | undefined) => {
    setEditing(next);
    tell();
  };

  const update = (nextKit: ViewKit<C>, nextOptions: EntityRecordOptions<C>) => {
    const { cache, data } = nextKit;
    const { entity, id } = nextOptions;

    if (entity !== current.options.entity || id !== current.options.id) {
      setEditing(undefined);
      openTabs = new Map();
    }

    current = { kit: nextKit, options: nextOptions };
    loaded.to([cache, data, entity, id], () => cache.watch(recordQuery(data, entity, id)));
  };

  update(kit, options);

  return {
    update,
    state: () => {
      const { kit, options } = current;

      if (editing !== undefined) {
        const shown = editing;
        const { form } = shown;
        const record = (loaded.state().data ?? form.initial) as AnyRecord;

        form.setTexts(kit.texts);

        const { submitting, formError } = form.state();

        // The same content while the form is typed in, until another field is asked for.
        const asked = itemsOf(shown.content.layout).map(pathOfView).filter(form.core.asked).join();
        const parts = keepParts([kit, form, record, asked], () => partsOf(kit, options, shown, record));

        return keepState([kit, form, parts, openTabs, submitting, formError], () => ({
          kind: 'form',
          form,
          parts,
          openTabs,
          submitting,
          formError,
        }));
      }

      const { data: record, isPending } = loaded.state();

      if (isPending) {
        return pending;
      }

      return record === undefined
        ? missing
        : keepState(
          [kit, record, options.entity, options.id, options.fields, options.shown, openTabs],
          () => ({
            kind: 'fields',
            fields: shownPartsOf(kit, options, record as AnyRecord),
            openTabs,
            editable: isEditable(options, record as AnyRecord),
          }),
        );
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
    openTab: (part, tab) => {
      openTabs = new Map(openTabs).set(part, tab);
      tell();
    },
    edit: () => {
      const { kit, options } = current;
      const record = loaded.state().data as AnyRecord | undefined;

      if (record !== undefined && editing === undefined && isEditable(options, record)) {
        showNow(kit.flows.editForm(options.entity, record, layoutOf(options)));
      }
    },
    save: async () => {
      const saved = editing;

      if (saved === undefined || saving !== undefined) {
        return;
      }

      const submitted = saved.form.requestSubmit();
      const isDone = submitted.then(({ ok }) => ok);

      saving = isDone;

      const { ok } = await submitted.finally(() => {
        if (saving === isDone) {
          saving = undefined;
        }
      });

      if (!ok) {
        // Once the form has rendered: it takes no focus while it is saved.
        requestAnimationFrame(saved.form.focusInvalid);
      } else if (saved === editing) {
        // Else it is another record's place by now.
        showNow(undefined);
      }
    },
    cancel: async () => {
      const given = editing;

      if (given === undefined || given.form.core.submitting()) {
        return;
      }

      if ((!hasChanges() || await current.kit.flows.askDiscard()) && given === editing) {
        showNow(undefined);
      }
    },
  };
}

function partsOf<C>(
  kit: ViewKit<C>,
  options: EntityRecordOptions<C>,
  { form, content }: PreparedForm<C>,
  record: AnyRecord,
): FormParts<C> {
  if (content.component !== undefined) {
    return { kind: 'own', content: kit.showForm(form, content) };
  }

  const inputs = new Map(itemsOf(content.layout).map((item) => [pathOfView(item), item]));
  const seen = new Set<string>();
  const views = viewsOf(kit, options);
  // A group is one field of the form, at the place of the first of its fields.
  const keyOf = (view: FieldViewOf<C>) => pathOfView(view).split('.')[0] ?? '';
  const shown = new Set(itemsOf(views).map(keyOf));
  // What only the form has comes first: on a record's page that is the title, its heading.
  const others = [...inputs.keys()].filter((key) => !shown.has(key));

  const entriesOf = (view: FieldViewOf<C>): readonly FormEntry<C>[] => {
    const key = keyOf(view);
    const item = inputs.get(key);

    if (item === undefined) {
      return shownFields(kit, options.entity, [view], record).map((field) => ({
        kind: 'value',
        key: field.key,
        field,
      }));
    }

    if (seen.has(key)) {
      return [];
    }

    seen.add(key);

    return form.core.asked(key) ? [{ kind: 'input', key, item }] : [];
  };

  return { kind: 'fields', fields: recordPartsOf([...others, ...views], entriesOf, labelsOf(kit, options)) };
}

// The sections' headings and the tabs' labels.
const labelsOf = <C>({ texts }: ViewKit<C>, { entity }: EntityRecordOptions<C>) => (key: string): string =>
  texts.label(entity.name, key);

/** The fields the record shows. */
const viewsOf = <C>(kit: ViewKit<C>, { entity, fields, shown }: EntityRecordOptions<C>): RecordLayoutOf<C> =>
  shown ?? fields ?? moduleFieldsOf(kit, entity);

const shownPartsOf = <C>(kit: ViewKit<C>, options: EntityRecordOptions<C>, record: AnyRecord) =>
  recordPartsOf(
    viewsOf(kit, options),
    (view) => shownFields(kit, options.entity, [view], record),
    labelsOf(kit, options),
  );

// The fields of the module's record page, else every one; the title first, which a page has as its heading.
function moduleFieldsOf<C>(kit: ViewKit<C>, entity: AnyEntity): RecordLayoutOf<C> {
  const described = kit.moduleOf(entity)?.page.fields;
  const isTitle = (view: FieldViewOf<C>) => pathOfView(view) === entity.title;

  // A link has no title.
  if (entity.title === '') {
    return isViews<C>(described) ? described : fieldPaths(entity);
  }

  if (isViews<C>(described)) {
    return itemsOf(described).some(isTitle) ? described : [entity.title, ...described];
  }

  return [entity.title, ...fieldPaths(entity).filter((path) => !isTitle(path))];
}

// The named fields that may change, for the form, each by its type; `undefined`: the module's form. A group's fields are
// saved together, so a single one of them stands for its group; each once.
function layoutOf<C>({ entity, fields }: EntityRecordOptions<C>): FormLayoutOf<C> | undefined {
  const editable = editableKeys(entity);

  if (fields === undefined) {
    return undefined;
  }

  const keys = itemsOf(fields).map((view) => pathOfView(view).split('.')[0] ?? '');

  return [...new Set(keys.filter((key) => editable.includes(key)))];
}

const isEditable = <C>(options: EntityRecordOptions<C>, record: AnyRecord): boolean =>
  record.can['edit'] !== false && (layoutOf(options) ?? editableKeys(options.entity)).length > 0;

/** Whether the fields and the form took each other's place. */
const isSwitch = (before: EntityRecordState<unknown>['kind'] | undefined, now: EntityRecordState<unknown>['kind']) =>
  (before === 'fields' && now === 'form') || (before === 'form' && now === 'fields');

/**
 * The focus after the fields and the form took each other's place, as the button that had it is gone: on the form's
 * first field that shows (a closed tab's do not), or on "Edit".
 */
function focusAfterSwitch(element: Element): void {
  // Once picoui's elements have rendered.
  requestAnimationFrame(() => {
    // In a dialog the form is the dialog's.
    const form = element.querySelector('form') ?? element.closest('form');
    const fields = [...(form?.elements ?? [])].filter((each) => element.contains(each));
    // A group of fields is one of the form's elements too, and so is "Save", which may be before them.
    const isField = (each: Element) =>
      each.localName !== 'fieldset' && (each as HTMLButtonElement).type !== 'submit'
      && each.closest('[hidden]') === null;
    const first = fields.find(isField)
      ?? element.querySelector('[data-edit]');

    (first as HTMLElement | null)?.focus();
  });
}
