import type { ComponentType } from 'react';
import { useMemo } from 'react';

import type { FileItem } from 'picoui/react';
import { FileUpload, useDialogs, useToasts } from 'picoui/react';

import type {
  AnyAction,
  AnyEntity,
  BaseRecord,
  FieldMap,
  FileRef,
  FileStore,
  NewValuesOf,
  ValuesOf,
} from '../../api/index.js';
import { DataError } from '../../data/data-error.js';
import { isLink } from '../../shared/model.js';
import { isComponent, textKey } from '../../shared/utils.js';
import type { KitTexts } from '../../texts/texts.js';
import type { FormContentProps, FormLayoutSpec } from '../api/index.js';
import { useChanges } from '../data/queries.js';
import { useOpenForm } from '../form/open-form.js';
import { useKit } from '../shared/context.js';
import { moduleOf } from '../shared/views.js';
import { useKitTexts } from '../texts/use-kit-texts.js';

export type { FlowOptions, RecordFlows };
export { actionLabel, addLabel, recordTitle, useRecordFlows };

type AnyRecord = BaseRecord & Readonly<Record<string, unknown>>;

type Values = Readonly<Record<string, unknown>>;

/** What a form shows: its fields, or a content of the app's own. */
type FormView = {
  readonly layout?: FormLayoutSpec;
  readonly content?: ComponentType<FormContentProps<never>>;
};

/** What a form's flow says besides the entity's own: values set and not shown, start values, its fields, its title. */
type FlowOptions = FormView & {
  readonly fixed?: Values;
  readonly initial?: Values;
  readonly title?: string;
};

/** The flows of records, with their dialogs, toasts and refreshes; each resolves whether it was done. */
type RecordFlows = {
  /** "New" (a link: "Add"): the form in a dialog, then `create`. */
  create(entity: AnyEntity, options?: FlowOptions): Promise<AnyRecord | undefined>;
  /** "Upload" of a file entity: several files in a drawer, a record each. `fixed`: their other values. */
  upload(entity: AnyEntity, fixed?: Values): Promise<boolean>;
  /** "Edit": the record's form in a dialog, then `update`; a link's own fields only, a file's name. */
  edit(entity: AnyEntity, record: AnyRecord, options?: FlowOptions): Promise<boolean>;
  /** "Delete" (a link: "Remove"): a question, then `remove`. */
  remove(entity: AnyEntity, records: readonly AnyRecord[]): Promise<boolean>;
  /** "Download" of a file entity's record. */
  download(record: AnyRecord): Promise<void>;
  /** An action: its parameters' form or its question, then `run`. */
  run(action: AnyAction, records: readonly AnyRecord[]): Promise<boolean>;
};

/** A record's title: its title field's value, a link's both sides, else its id. */
const recordTitle = (entity: AnyEntity, record: Values): string => {
  if (entity.link !== undefined) {
    const refs = (record as Partial<BaseRecord>).refs ?? {};

    return entity.link.flatMap((side) => refs[side]?.map((ref) => ref.title) ?? []).join(' – ');
  }

  return String(record[entity.title] ?? record['id'] ?? '');
};

/** An action's label: the app's text of `<entity><Action>`, else its name made readable. */
const actionLabel = (texts: KitTexts, action: AnyAction) => texts.label(action.entity.name, action.name);

/** What adds a record to a list: "New", a link's "Add member" (its other side), a file's "Upload". */
const addLabel = (texts: KitTexts, entity: AnyEntity, fixed: Values = {}) => {
  if (entity.file) {
    return texts.kit('upload');
  }

  const side = entity.link?.find((each) => !(each in fixed));
  const target = side === undefined ? undefined : entity.fields[side]?.target?.();

  return target === undefined ? texts.kit('new') : texts.kit('addRecord', { entity: texts.entity(target) });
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

function useRecordFlows(): RecordFlows {
  const dialogs = useDialogs();
  const toasts = useToasts();
  const texts = useKitTexts();
  const openForm = useOpenForm();
  const changes = useChanges();
  const { app, files } = useKit();

  return useMemo(() => {
    // What an entity's form shows: what the call says, else its module's; a file's name; of a link to edit, its own fields.
    const viewOf = (entity: AnyEntity, edited: boolean, { layout, content }: FormView) => {
      if (content !== undefined) {
        return { content: content as ComponentType<FormContentProps<FieldMap>> };
      }

      const own = layout ?? formOf(entity, edited);

      return own === undefined
        ? {}
        : isComponent(own)
        ? { content: own as ComponentType<FormContentProps<FieldMap>> }
        : { layout: own };
    };

    const formOf = (entity: AnyEntity, edited: boolean) => {
      if (entity.file && edited) {
        return [entity.title];
      }

      if (isLink(entity) && edited) {
        return Object.entries(entity.fields).flatMap(([key, field]) =>
          field.computed || field.readOnly || entity.link?.includes(key) === true ? [] : [key]
        );
      }

      return moduleOf(app, entity)?.[1].form;
    };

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

    const flows: RecordFlows = {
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

        toasts.success(texts.kit(isLink(entity) ? 'added' : 'created', { title: recordTitle(entity, created) }));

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
          content: (
            <UploadContent
              store={files}
              staged={staged}
              label={texts.entity(entity, true)}
              onChange={(items) => {
                chosen = items.flatMap((item) => staged.get(item.result ?? '') ?? []);
              }}
            />
          ),
          buttons: { confirm: texts.kit('apply') },
        });

        for await (const submit of handle) {
          try {
            // After a failure only what is not saved yet.
            for (const file of chosen.filter((each) => staged.has(each.id))) {
              await changes.create(entity, { ...fixed, name: file.name, file: [file] } as NewValuesOf<FieldMap>);
              staged.delete(file.id);
            }

            submit.accept();
          } catch (error) {
            report(error);
            submit.reject();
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

      async edit(entity, record, { fixed = {}, initial = {}, title, ...view } = {}) {
        let saved: AnyRecord | undefined;

        const values = await openForm(entity, {
          title: title ?? texts.kit('editRecord', { entity: texts.entity(entity) }),
          initial: { ...record, ...initial, ...fixed },
          fixed,
          ...viewOf(entity, true, view),
          // The fields the form leaves out keep the record's values.
          submit: async (values) => {
            saved = await changes.update(
              entity,
              record.id,
              { ...record, ...values } as ValuesOf<FieldMap>,
              record.version,
            );
          },
        });

        if (values === undefined || saved === undefined) {
          return false;
        }

        toasts.success(texts.kit('saved', { title: recordTitle(entity, saved) }));

        return true;
      },

      async remove(entity, records) {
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
            title: one
              ? texts.kit(linked ? 'removeQuestion' : 'deleteQuestion', { title })
              : texts.kit(linked ? 'removeManyQuestion' : 'deleteManyQuestion', { count: records.length }),
            content: linked
              ? texts.kit('removeLink')
              : [note, texts.kit('deleteNote')].filter((each) => each !== null).join(' '),
            buttons: { confirm: texts.kit(linked ? 'remove' : 'delete') },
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

      async run(action, records) {
        const label = actionLabel(texts, action);
        const ids = records.map((record) => record.id);
        const [first] = records;
        const params = first === undefined ? {} : { title: recordTitle(action.entity, first) };
        const textOf = (part: string) => texts.app(textKey(action.entity.name, action.name, part), params);

        if (action.params !== undefined) {
          const values = await openForm(action.params, {
            title: label,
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
    };

    return flows;
  }, [app, changes, dialogs, files, openForm, texts, toasts]);
}

type UploadContentProps = {
  store: FileStore;
  /** The uploaded files by their id, as the store gave them. */
  staged: Map<string, FileRef>;
  label: string;
  onChange: (items: readonly FileItem[]) => void;
};

// The upload's content: picoui's file upload on the files' port.
function UploadContent({ store, staged, label, onChange }: UploadContentProps) {
  return (
    <FileUpload
      label={label}
      multiple
      previews
      required
      onChange={onChange}
      upload={async ({ file, signal, onProgress }) => {
        const stored = await store.upload(file, {
          signal,
          onProgress: (loaded, total) => onProgress(total === 0 ? 1 : loaded / total),
        });

        staged.set(stored.id, stored);

        return stored.id;
      }}
    />
  );
}
