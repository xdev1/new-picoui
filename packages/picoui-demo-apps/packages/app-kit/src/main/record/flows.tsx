import { useMemo } from 'react';

import { useDialogs, useToasts } from 'picoui/react';

import type { AnyAction, AnyEntity, BaseRecord, FieldMap, NewValuesOf, ValuesOf } from '../api/index.js';
import { moduleOf } from '../app/navigation.js';
import { DataError } from '../data/data-error.js';
import { useChanges } from '../data/queries.js';
import { useOpenForm } from '../form/open-form.js';
import { useKit } from '../shared/context.js';
import { textKey } from '../shared/utils.js';
import type { KitTexts } from '../texts/texts.js';
import { useKitTexts } from '../texts/texts.js';

export type { RecordFlows };
export { actionLabel, recordTitle, useRecordFlows };

type AnyRecord = BaseRecord & Readonly<Record<string, unknown>>;

/** The flows of records, with their dialogs, toasts and refreshes; each resolves whether it was done. */
type RecordFlows = {
  /** "New": the form in a dialog, then `create`. `fixed`: values set and not shown (the parent). */
  create(entity: AnyEntity, fixed?: Readonly<Record<string, unknown>>): Promise<AnyRecord | undefined>;
  /** "Edit": the record's form in a dialog, then `update`. */
  edit(entity: AnyEntity, record: AnyRecord): Promise<boolean>;
  /** "Delete": a question, then `remove`. */
  remove(entity: AnyEntity, records: readonly AnyRecord[]): Promise<boolean>;
  /** An action: its parameters' form or its question, then `run`. */
  run(action: AnyAction, records: readonly AnyRecord[]): Promise<boolean>;
};

/** A record's title: its title field's value, else its id. */
const recordTitle = (entity: AnyEntity, record: Readonly<Record<string, unknown>>) =>
  String(record[entity.title] ?? record['id'] ?? '');

/** An action's label: the app's text of `<entity><Action>`, else its name made readable. */
const actionLabel = (texts: KitTexts, action: AnyAction) => texts.label(action.entity.name, action.name);

function useRecordFlows(): RecordFlows {
  const dialogs = useDialogs();
  const toasts = useToasts();
  const texts = useKitTexts();
  const openForm = useOpenForm();
  const changes = useChanges();
  const { app } = useKit();

  return useMemo(() => {
    const layoutOf = (entity: AnyEntity) => moduleOf(app, entity)?.[1].form;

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

    const flows: RecordFlows = {
      async create(entity, fixed = {}) {
        let created: AnyRecord | undefined;
        const layout = layoutOf(entity);

        const values = await openForm(entity as AnyEntity, {
          title: texts.kit('newRecord', { entity: texts.entity(entity) }),
          fixed,
          initial: fixed,
          ...(layout === undefined ? {} : { layout }),
          submit: async (values) => {
            created = await changes.create(entity, values as NewValuesOf<FieldMap>);
          },
        });

        if (values === undefined || created === undefined) {
          return undefined;
        }

        toasts.success(texts.kit('created', { title: recordTitle(entity, created) }));

        return created;
      },

      async edit(entity, record) {
        const layout = layoutOf(entity);
        let saved: AnyRecord | undefined;

        const values = await openForm(entity as AnyEntity, {
          title: texts.kit('editRecord', { entity: texts.entity(entity) }),
          initial: record as never,
          ...(layout === undefined ? {} : { layout }),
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

        if (first === undefined) {
          return false;
        }

        {
          using scope = dialogs.scope();
          const answer = await scope.confirm({
            title: records.length === 1
              ? texts.kit('deleteQuestion', { title: recordTitle(entity, first) })
              : texts.kit('deleteManyQuestion', { count: records.length }),
            content: texts.kit('deleteNote'),
            buttons: { confirm: texts.kit('delete') },
            critical: true,
          });

          if (answer.canceled) {
            return false;
          }

          try {
            await changes.remove(entity, records.map((record) => record.id));
          } catch (error) {
            report(error);

            return false;
          }
        }

        toasts.success(texts.kit('deleted', { count: records.length }));

        return true;
      },

      async run(action, records) {
        const label = actionLabel(texts, action);
        const ids = records.map((record) => record.id);
        const [first] = records;

        if (action.params !== undefined) {
          const values = await openForm(action.params, {
            title: label,
            confirm: label,
            labels: textKey(action.entity.name, action.name),
            submit: async (params) => {
              await changes.run(action, ids, params as never);
            },
          });

          if (values === undefined) {
            return false;
          }
        } else if (action.confirm === false) {
          try {
            await changes.run(action, ids, {} as never);
          } catch (error) {
            report(error);

            return false;
          }
        } else {
          using scope = dialogs.scope();
          const answer = await scope.confirm({
            title: first === undefined
              ? label
              : texts.kit('actionQuestion', { action: label, title: recordTitle(action.entity, first) }),
            buttons: { confirm: label },
            critical: action.confirm === 'critical',
          });

          if (answer.canceled) {
            return false;
          }

          try {
            await changes.run(action, ids, {} as never);
          } catch (error) {
            report(error);

            return false;
          }
        }

        toasts.success(texts.kit('actionDone', { action: label }));

        return true;
      },
    };

    return flows;
  }, [app, changes, dialogs, openForm, texts, toasts]);
}
