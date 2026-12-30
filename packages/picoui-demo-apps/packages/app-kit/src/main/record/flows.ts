import type {
  AnyAction,
  AnyEntity,
  FieldMap,
  FileRef,
  FileStore,
  MovePosition,
  NewValuesOf,
  ValuesOf,
} from 'domain-spec';
import { DataError } from 'domain-spec';
import { editableKeys, editedKeys, isEmpty, isLink } from 'domain-spec/reading';

import type { FileItem, UploadFunction } from 'picoui';

import type { DataChanges } from '../data/data-changes.js';
import type { FormDialogOptions, OpenForm, PreparedForm } from '../form/open-form.js';
import { prepareForm } from '../form/open-form.js';
import type { EntityListOptions } from '../list/entity-list.js';
import type { ViewDialogs, ViewToasts } from '../shared/overlays.js';
import { isList, textKey } from '../shared/utils.js';
import type { AnyRecord, Values } from '../shared/view-kit.js';
import type { FormLayoutOf } from '../shared/views.js';
import { actionLabel, addLabel, recordTitle } from '../texts/labels.js';
import type { KitTexts } from '../texts/texts.js';

export type { ActionDialog, FlowOptionsOf, FlowsKit, KitFlows, RecordFlowsOf, UploadView };
export { createRecordFlows };

/**
 * What a form's flow says besides the entity's own: values set and not shown, start values, its fields (or a content of
 * the app's own), its title. `P` is the type of that content's component.
 */
type FlowOptionsOf<C, P extends object = object> = {
  readonly layout?: FormLayoutOf<C>;
  readonly content?: P;
  readonly fixed?: Values;
  readonly initial?: Values;
  readonly title?: string;
};

/** The dialog of an action's form. */
type ActionDialog = Pick<FormDialogOptions<unknown>, 'width' | 'maximizable'>;

/** The flows of records, with their dialogs, toasts and refreshes; each resolves whether it was done. */
type RecordFlowsOf<C, P extends object = object> = {
  /** "New" (a link: "Add"): the form in a dialog, then `create`. */
  create(entity: AnyEntity, options?: FlowOptionsOf<C, P>): Promise<AnyRecord | undefined>;
  /** "Upload" of a file entity: several files in a drawer, a record each. `fixed`: their other values. */
  upload(entity: AnyEntity, fixed?: Values): Promise<boolean>;
  /** "Edit": the record's form in a dialog, then `update`; a link's own fields only, a file's name. */
  edit(entity: AnyEntity, record: AnyRecord, options?: FlowOptionsOf<C, P>): Promise<boolean>;
  /** "Delete" (a link: "Remove"): a question (`question`: in place of the kit's), then `remove`. */
  remove(entity: AnyEntity, records: readonly AnyRecord[], question?: string): Promise<boolean>;
  /** "Download" of a file entity's record. */
  download(record: AnyRecord): Promise<void>;
  /**
   * An action: its parameters' form or its question, then `run`. The form of an action on one record starts with the
   * record's values of the same names.
   */
  run(action: AnyAction, records: readonly AnyRecord[], dialog?: ActionDialog): Promise<boolean>;
  /** A record at its new place, without a word; one that is refused is reported, and rejects. */
  move(entity: AnyEntity, id: string, to: MovePosition): Promise<void>;
  /** The records of one parent (`where`) in a drawer: to add, edit, delete and drag them, each at once. */
  manage(entity: AnyEntity, where: Values): Promise<void>;
};

/** The flows with what only the kit's own views use of them. */
type KitFlows<C> = RecordFlowsOf<C> & {
  /**
   * A record's form outside a dialog: that of "Edit", or with other fields. Submitted, it saves the record like the
   * dialog's.
   */
  editForm(entity: AnyEntity, record: AnyRecord, layout?: FormLayoutOf<C>): PreparedForm<C>;
  /** A new record's form, with every field that is edited but the `fixed` ones, whose values it gets. */
  createForm(entity: AnyEntity, onCreated: (created: AnyRecord) => void, fixed?: Values): PreparedForm<C>;
  /** Asks whether unsaved changes may go. */
  askDiscard(): Promise<boolean>;
};

/** The content of the upload's dialog: picoui's file upload with these. */
type UploadView = {
  readonly label: string;
  readonly upload: UploadFunction;
  readonly onChange: (items: readonly FileItem[]) => void;
};

/** What the flows need of their app and of React. */
type FlowsKit<C> = {
  readonly texts: KitTexts;
  readonly changes: DataChanges;
  readonly files: FileStore | undefined;
  readonly dialogs: ViewDialogs<C>;
  readonly toasts: ViewToasts;
  readonly openForm: OpenForm<C>;
  /** The form an entity's module describes: its fields, or a component of the app's. */
  formOf(entity: AnyEntity): FormLayoutOf<C> | object | undefined;
  showUpload(view: UploadView): C;
  /** An entity's list as the content of a drawer, as high as it. */
  showList(list: EntityListOptions<C>): C;
};

// The sums of the records' numbers, and how many different ones their lists have: what a delete's note may name.
function sumsOf(entity: AnyEntity, records: readonly AnyRecord[]): Record<string, number> {
  const sums: Record<string, number> = { count: records.length };

  for (const [key, field] of Object.entries(entity.fields)) {
    if (field.kind === 'number' || field.kind === 'count') {
      sums[key] = records.reduce((sum, record) => sum + Number(record[key] ?? 0), 0);
    } else if (field.multiple) {
      sums[key] = new Set(records.flatMap((record) => (record[key] as readonly unknown[] | undefined) ?? [])).size;
    }
  }

  return sums;
}

/** The flows of records: what the views' buttons do. */
function createRecordFlows<C>(kit: FlowsKit<C>): KitFlows<C> {
  const { texts, changes, files, dialogs, toasts, openForm, showUpload, showList } = kit;

  // What an entity's form shows: what the call says, else its module's; a file's name; of a link to edit, its own fields.
  const viewOf = (entity: AnyEntity, edited: boolean, { layout, content }: FlowOptionsOf<C>) => {
    const own = content ?? layout ?? formOf(entity, edited);

    return own === undefined ? {} : isLayout<C>(own) ? { layout: own } : { content: own };
  };

  const formOf = (entity: AnyEntity, edited: boolean) =>
    edited && (entity.file || isLink(entity)) ? editableKeys(entity) : kit.formOf(entity);

  // What the form of a record that is there starts with, shows and saves.
  const editOptions = (
    entity: AnyEntity,
    record: AnyRecord,
    { fixed = {}, initial = {}, ...view }: FlowOptionsOf<C>,
    onSaved: (saved: AnyRecord) => void,
  ) => ({
    initial: { ...record, ...initial, ...fixed },
    fixed,
    ...viewOf(entity, true, view),
    submit: async (values: Values) => {
      // The fields the form leaves out keep the record's values.
      const all = { ...record, ...values } as ValuesOf<FieldMap>;

      try {
        onSaved(await changes.update(entity, record.id, all, record.version));
      } catch (error) {
        // Someone else's change: once this form is given up, the record shows as it is now.
        if (error instanceof DataError && error.kind === 'conflict') {
          void changes.refresh([entity]);
        }

        throw error;
      }
    },
  });

  const reportSaved = (entity: AnyEntity, saved: AnyRecord) =>
    toasts.success(texts.kit('saved', { title: recordTitle(entity, saved) }));

  const reportCreated = (entity: AnyEntity, created: AnyRecord) =>
    toasts.success(texts.kit(isLink(entity) ? 'added' : 'created', { title: recordTitle(entity, created) }));

  // An error of a change that has no dialog to show it in.
  const report = (error: unknown) => {
    if (!(error instanceof DataError)) {
      console.error(error);
    }

    const message = error instanceof DataError
      ? texts.message(error.detail ?? { key: error.kind === 'invalid' ? 'failed' : error.kind })
      : texts.kit('failed');

    toasts.error(message);
  };

  const attempt = async (change: () => Promise<unknown>) => {
    try {
      await change();

      return true;
    } catch (error) {
      report(error);

      return false;
    }
  };

  return {
    async create(entity, { fixed = {}, initial = {}, title, ...view } = {}) {
      let created: AnyRecord | undefined;

      const values = await openForm(entity, {
        title: title ?? (isLink(entity)
          ? addLabel(texts, entity, fixed)
          : texts.kit('newRecord', { entity: texts.entity(entity) })),
        fixed,
        initial: { ...initial, ...fixed },
        ...viewOf(entity, false, view),
        ...(isLink(entity) ? { confirm: texts.kit('add') } : {}),
        submit: async (values) => {
          created = await changes.create(entity, values as NewValuesOf<FieldMap>);
        },
      });

      if (values === undefined || created === undefined) {
        return undefined;
      }

      reportCreated(entity, created);

      return created;
    },

    async upload(entity, fixed = {}) {
      if (files === undefined) {
        throw new Error('app-kit: no files\' port; give one to the AppRoot (`files`).');
      }

      const staged = new Map<string, FileRef>();
      let chosen: readonly FileRef[] = [];

      const handle = dialogs.form({
        title: texts.kit('uploadRecords', { entity: texts.entity(entity, true) }),
        surface: 'drawer',
        width: 'medium',
        content: showUpload({
          label: texts.entity(entity, true),
          upload: async ({ file, signal, onProgress }) => {
            const stored = await files.upload(file, {
              signal,
              onProgress: (loaded, total) => onProgress(total === 0 ? 1 : loaded / total),
            });

            staged.set(stored.id, stored);

            return stored.id;
          },
          onChange: (items) => {
            chosen = items.flatMap((item) => staged.get(item.result ?? '') ?? []);
          },
        }),
        guardClose: true,
        buttons: { confirm: texts.kit('apply') },
      });

      for await (const attempt of handle) {
        if (attempt.kind === 'close') {
          attempt.accept();

          continue;
        }

        try {
          // After a failure only what is not saved yet.
          for (const file of chosen.filter((each) => staged.has(each.id))) {
            await changes.create(entity, { ...fixed, name: file.name, file: [file] } as NewValuesOf<FieldMap>);
            staged.delete(file.id);
          }

          attempt.accept();
        } catch (error) {
          report(error);
          attempt.reject();
        }
      }

      const answer = await handle;

      // What no record took: files removed from the list again, or all of a canceled dialog.
      await files.discard([...staged.values()]);

      if (answer.canceled || chosen.length === 0) {
        return false;
      }

      toasts.success(texts.kit('uploaded', { count: chosen.length, title: chosen[0]?.name }));

      return true;
    },

    async edit(entity, record, { title, ...options } = {}) {
      let saved: AnyRecord | undefined;

      const values = await openForm(entity, {
        title: title ?? texts.kit('editRecord', { entity: texts.entity(entity) }),
        ...editOptions(entity, record, options, (record) => {
          saved = record;
        }),
      });

      if (values === undefined || saved === undefined) {
        return false;
      }

      reportSaved(entity, saved);

      return true;
    },

    editForm: (entity, record, layout) =>
      prepareForm(
        entity,
        editOptions(entity, record, layout === undefined ? {} : { layout }, (saved) => reportSaved(entity, saved)),
        texts,
        files,
      ),

    createForm: (entity, onCreated, fixed = {}) =>
      prepareForm(
        entity,
        {
          initial: fixed,
          fixed,
          layout: editedKeys(entity.fields),
          submit: async (values) => {
            const created = await changes.create(entity, values as NewValuesOf<FieldMap>);

            reportCreated(entity, created);
            onCreated(created);
          },
        },
        texts,
        files,
      ),

    async askDiscard() {
      using scope = dialogs.scope();

      const { canceled } = await scope.confirm({
        title: texts.kit('discardQuestion'),
        buttons: { confirm: texts.kit('discard'), cancel: texts.kit('keepEditing') },
        critical: false,
      });

      return !canceled;
    },

    async remove(entity, chosen, question) {
      // Of several chosen ones, those that may go.
      const records = chosen.filter((record) => record.can['remove'] !== false);

      if (records.length === 0 && chosen.length > 0) {
        report(new DataError('forbidden'));
      }

      const [first] = records;
      const linked = isLink(entity);

      if (first === undefined) {
        return false;
      }

      {
        using scope = dialogs.scope();
        const one = records.length === 1;
        const title = recordTitle(entity, first);
        const note = texts.app(textKey(entity.name, 'deleteNote'), sumsOf(entity, records));

        const answer = await scope.confirm({
          title: question !== undefined
            ? question
            : one
            ? texts.kit(linked ? 'removeQuestion' : 'deleteQuestion', { title })
            : texts.kit(linked ? 'removeManyQuestion' : 'deleteManyQuestion', { count: records.length }),
          content: linked
            ? texts.kit('removeLink')
            : [note, texts.kit('deleteNote')].filter((each) => each !== null).join(' '),
          buttons: { confirm: texts.kit(linked ? 'remove' : 'delete'), cancel: texts.kit('cancel') },
          critical: true,
        });

        if (
          answer.canceled || !(await attempt(() => changes.remove(entity, records.map((record) => record.id))))
        ) {
          return false;
        }
      }

      toasts.success(texts.kit(linked ? 'removed' : 'deleted', { count: records.length }));

      return true;
    },

    async download(record) {
      const file = (record['file'] as readonly FileRef[] | undefined)?.[0];
      const url = file === undefined ? undefined : files?.url(file);

      if (url === undefined) {
        await dialogs.info({ title: String(record['name'] ?? ''), content: texts.kit('noContent') });

        return;
      }

      const link = document.createElement('a');

      link.href = url;
      link.download = String(record['name'] ?? file?.name ?? '');
      link.click();
    },

    async run(action, records, dialog = {}) {
      const label = actionLabel(texts, action);
      const ids = records.map((record) => record.id);
      const [first] = records;
      const params = first === undefined ? {} : { title: recordTitle(action.entity, first) };
      const textOf = (part: string) => texts.app(textKey(action.entity.name, action.name, part), params);

      if (action.params !== undefined) {
        const values = await openForm(action.params, {
          title: label,
          ...(action.target === 'one' && first !== undefined
            ? { subtitle: params.title ?? '', initial: valuesOf(action.params, first) }
            : {}),
          ...dialog,
          confirm: label,
          labels: textKey(action.entity.name, action.name),
          submit: async (values) => {
            await changes.run(action, ids, values as never);
          },
        });

        if (values === undefined) {
          return false;
        }
      } else {
        using scope = dialogs.scope();

        if (action.confirm !== false) {
          const question = textOf('question');

          const answer = await scope.confirm({
            title: first === undefined || question !== null
              ? label
              : texts.kit('actionQuestion', { action: label, ...params }),
            ...(question === null ? {} : { content: question }),
            buttons: { confirm: label, cancel: textOf('keep') ?? texts.kit('cancel') },
            critical: action.confirm === 'critical',
          });

          if (answer.canceled) {
            return false;
          }
        }

        if (!(await attempt(() => changes.run(action, ids, {} as never)))) {
          return false;
        }
      }

      toasts.success(textOf('done') ?? texts.kit('actionDone', { action: label }));

      return true;
    },

    async move(entity, id, to) {
      try {
        await changes.move(entity, id, to);
      } catch (error) {
        report(error);

        throw error;
      }
    },

    async manage(entity, where) {
      await dialogs.info({
        title: texts.entity(entity, true),
        surface: 'drawer',
        width: 'medium',
        icon: false,
        content: showList({ entity, where, fixed: where, numbered: true }),
        buttons: { ok: texts.kit('close') },
      });
    },
  };
}

// The record's values an action asks for by the same names.
const valuesOf = (params: FieldMap, record: AnyRecord): Values =>
  Object.fromEntries(Object.keys(params).filter((key) => !isEmpty(record[key])).map((key) => [key, record[key]]));

const isLayout = <C>(value: object): value is FormLayoutOf<C> => isList(value);
