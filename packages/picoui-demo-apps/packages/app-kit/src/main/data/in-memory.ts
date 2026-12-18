import type {
  ActionHandler,
  ActionSpec,
  AnyAction,
  AnyEntity,
  AppSpec,
  BaseRecord,
  ComputedValues,
  DataProvider,
  EntityFilters,
  FieldMap,
  FieldMessage,
  FindQuery,
  InMemoryDb,
  InMemoryOptions,
  MovePosition,
  NewValuesOf,
  RecordOf,
  RecordRef,
  RecordValuesOf,
  SeedRecords,
  StoredRecord,
  ValuesOf,
} from '../api/index.js';
import { entitiesOf, fieldAt, relationsTo } from '../shared/model.js';
import { compareValues, isEmpty, readPath, sameValue } from '../shared/values.js';
import { DataError } from './data-error.js';

export { computedValues, entityFilters, handle, inMemoryProvider, seed };

type Row = Record<string, unknown> & { id: string };

type Table = { entity: AnyEntity; rows: Map<string, Row>; versions: Map<string, number>; next: number };

/** An entity's first records, typed by its fields. */
function seed<E extends AnyEntity>(
  entity: E,
  records: readonly (NewValuesOf<E['fields']> & { readonly id?: string })[],
): SeedRecords {
  return { entity, records };
}

/** An entity's computed values, a function per field, of the record and the records. */
function computedValues<E extends AnyEntity>(
  entity: E,
  values: {
    readonly [K in keyof RecordValuesOf<E['fields']>]?: (
      record: StoredRecord<E>,
      db: InMemoryDb,
    ) => RecordValuesOf<E['fields']>[K];
  },
): ComputedValues {
  return { entity, values: values as ComputedValues['values'] };
}

/** An entity's filters besides its fields: whether a record matches the filter's value. */
function entityFilters<E extends AnyEntity>(
  entity: E,
  filters: {
    readonly [K in keyof E['filters']]?: (
      record: StoredRecord<E>,
      value: ValuesOf<E['filters']>[K & keyof ValuesOf<E['filters']>],
      db: InMemoryDb,
    ) => boolean;
  },
): EntityFilters {
  return { entity, filters: filters as EntityFilters['filters'] };
}

/** What an action does: the record's changed values, or changes through `db`. */
function handle<E extends AnyEntity, P extends FieldMap>(
  action: ActionSpec<E, P>,
  run: NoInfer<(record: StoredRecord<E>, params: ValuesOf<P>, db: InMemoryDb) => Partial<ValuesOf<E['fields']>> | void>,
): ActionHandler {
  return { action: action as unknown as AnyAction, run: run as ActionHandler['run'] };
}

/**
 * The kit's data provider in memory, for demos and tests: the app's entities with their relations (counts, what a
 * delete does, links), queries, versions, orders, actions, with the app's functions for what a backend computes.
 */
function inMemoryProvider(app: AppSpec, options: InMemoryOptions = {}): DataProvider {
  const tables = new Map<string, Table>();
  const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

  for (const entity of entitiesOf(app)) {
    tables.set(entity.name, { entity, rows: new Map(), versions: new Map(), next: 1 });
  }

  const tableOf = (entity: AnyEntity) => {
    const table = tables.get(entity.name);

    if (table === undefined) {
      throw new Error(`The entity "${entity.name}" is not one of the app's.`);
    }

    return table;
  };

  const insert = (entity: AnyEntity, values: Readonly<Record<string, unknown>>, id?: string) => {
    const table = tableOf(entity);
    const key = id ?? `${entity.name}-${table.next++}`;

    table.rows.set(key, { ...withDefaults(entity, values), id: key });
    table.versions.set(key, 1);

    return key;
  };

  const patch = (entity: AnyEntity, id: string, values: Readonly<Record<string, unknown>>) => {
    const table = tableOf(entity);
    const row = table.rows.get(id);

    if (row !== undefined) {
      table.rows.set(id, { ...row, ...values, id });
      table.versions.set(id, (table.versions.get(id) ?? 0) + 1);
    }
  };

  const db: InMemoryDb = {
    all: <E extends AnyEntity>(entity: E) => [...tableOf(entity).rows.values()] as unknown as StoredRecord<E>[],
    get: <E extends AnyEntity>(entity: E, id: string) =>
      tableOf(entity).rows.get(id) as unknown as StoredRecord<E> | undefined,
    insert: (entity, values) => insert(entity, values),
    patch: (entity, id, values) => patch(entity, id, values),
  };

  for (const { entity, records } of options.seed ?? []) {
    for (const record of records) {
      insert(entity, record, record.id);
    }
  }

  const computers = new Map(options.computed?.map((each) => [each.entity.name, each.values]));
  const filterers = new Map(options.filters?.map((each) => [each.entity.name, each.filters]));
  const handlers = new Map(options.actions?.map((each) => [each.action, each]));

  const titleOf = (entity: AnyEntity, id: string) => {
    const row = tableOf(entity).rows.get(id);

    return row === undefined ? id : String(row[entity.title] ?? id);
  };

  // A record as the provider gives it: its values with the computed ones, its refs, version and rights.
  const recordOf = (entity: AnyEntity, row: Row) => {
    const values: Record<string, unknown> = { ...row };
    const ownComputers = computers.get(entity.name) ?? {};

    for (const [key, field] of Object.entries(entity.fields)) {
      if (field.kind === 'count' && field.target !== undefined && field.via !== undefined) {
        const via = field.via;

        values[key] = [...tableOf(field.target()).rows.values()].filter((other) => pointsTo(other[via], row.id)).length;
      } else if (field.computed) {
        values[key] = (ownComputers[key] as ((record: Row, data: InMemoryDb) => unknown) | undefined)?.(row, db);
      }
    }

    const refs: Record<string, RecordRef[]> = {};

    for (const [key, field] of Object.entries(entity.fields)) {
      const target = field.kind === 'belongsTo' ? field.target?.() : undefined;

      if (target !== undefined) {
        const ids = [values[key]].flat().filter((id): id is string => typeof id === 'string');

        refs[key] = ids.map((id) => ({ entity: target.name, id, title: titleOf(target, id) }));
      }
    }

    const rights = options.can?.(entity, values) ?? allRights(app, entity);
    const base: BaseRecord = {
      id: row.id,
      version: String(tableOf(entity).versions.get(row.id) ?? 1),
      can: rights,
      refs,
    };

    return Object.freeze({ ...values, ...base });
  };

  const matches = (entity: AnyEntity, record: Readonly<Record<string, unknown>>, row: Row, where: object) =>
    Object.entries(where).every(([key, condition]) => {
      if (condition === undefined) {
        return true;
      }

      if (key in entity.filters) {
        const filter = filterers.get(entity.name)?.[key] as
          | ((record: Row, value: unknown, data: InMemoryDb) => boolean)
          | undefined;

        if (filter === undefined) {
          throw new Error(`The filter "${key}" of "${entity.name}" has no function of the in-memory adapter.`);
        }

        return filter(row, condition, db);
      }

      return meets(readPath(record, key), condition, collator);
    });

  const searched = (entity: AnyEntity, record: Readonly<Record<string, unknown>>, text: string) => {
    const lower = text.trim().toLowerCase();

    return lower === '' || entity.search.some((key) => String(record[key] ?? '').toLowerCase().includes(lower));
  };

  const ordered = (entity: AnyEntity, records: Readonly<Record<string, unknown>>[], query: FindQuery<AnyEntity>) => {
    const sort = query.sort ?? (entity.sort === undefined ? [] : [{ field: entity.sort, direction: 'asc' as const }]);

    // Records with an order of their own keep it (the order of their table) unless sorted.
    if (sort.length === 0) {
      return records;
    }

    return records.toSorted((a, b) => {
      for (const { field, direction } of sort) {
        const spec = fieldAt(entity, field);
        const [x, y] = spec?.kind === 'belongsTo'
          ? [refTitle(a, field), refTitle(b, field)]
          : [readPath(a, field), readPath(b, field)];
        const result = compareValues(spec, x, y, collator);

        if (result !== 0) {
          return direction === 'desc' ? -result : result;
        }
      }

      return 0;
    });
  };

  const found = (entity: AnyEntity, id: string) => {
    const row = tableOf(entity).rows.get(id);

    if (row === undefined) {
      throw new DataError('notFound');
    }

    return row;
  };

  const wait = async (signal?: AbortSignal) => {
    signal?.throwIfAborted();

    if ((options.delay ?? 0) > 0) {
      await new Promise((resolve) => setTimeout(resolve, options.delay));
    }

    signal?.throwIfAborted();
  };

  const checkValues = (entity: AnyEntity, values: Readonly<Record<string, unknown>>, id?: string) => {
    const messages: Record<string, FieldMessage> = {};

    for (const [key, field] of Object.entries(entity.fields)) {
      if (field.computed) {
        continue;
      }

      if (field.presence === 'required' && isEmpty(values[key])) {
        messages[key] = { key: 'required' };
      } else if (field.unique && !isEmpty(values[key])) {
        const taken = [...tableOf(entity).rows.values()].some((row) =>
          row.id !== id && collator.compare(String(row[key]), String(values[key])) === 0
        );

        if (taken) {
          messages[key] = { key: 'unique' };
        }
      }
    }

    if (entity.link !== undefined) {
      const [a, b] = entity.link;
      const twice = [...tableOf(entity).rows.values()].some((row) =>
        row.id !== id && row[a] === values[a] && row[b] === values[b]
      );

      if (twice) {
        messages[b] = { key: 'linkedTwice' };
      }
    }

    if (Object.keys(messages).length > 0) {
      throw new DataError('invalid', { fields: messages });
    }
  };

  // What removing records does: the records removed with them (`cascade`), the fields cleared (`clear`); refused when
  // another record still points to one of them (`restrict`).
  const removal = (entity: AnyEntity, ids: readonly string[]) => {
    const removed = new Map<string, Set<string>>();
    const cleared: { entity: AnyEntity; id: string; field: string; gone: string }[] = [];

    const visit = (current: AnyEntity, id: string) => {
      const set = removed.get(current.name) ?? new Set<string>();

      if (set.has(id)) {
        return;
      }

      set.add(id);
      removed.set(current.name, set);

      for (const relation of relationsTo(app, current)) {
        for (const row of tableOf(relation.entity).rows.values()) {
          if (pointsTo(row[relation.field], id)) {
            if (relation.spec.onDelete === 'cascade') {
              visit(relation.entity, row.id);
            } else if (relation.spec.onDelete === 'clear') {
              cleared.push({ entity: relation.entity, id: row.id, field: relation.field, gone: id });
            } else {
              cleared.push({ entity: relation.entity, id: row.id, field: '', gone: id });
            }
          }
        }
      }
    };

    ids.forEach((id) => visit(entity, id));

    const restricted = cleared.find((each) =>
      each.field === '' && removed.get(each.entity.name)?.has(each.id) !== true
    );

    if (restricted !== undefined) {
      throw new DataError('invalid', {
        message: { key: 'removeRestricted', params: { entity: restricted.entity.name } },
      });
    }

    return () => {
      for (const each of cleared) {
        if (each.field !== '' && removed.get(each.entity.name)?.has(each.id) !== true) {
          const row = tableOf(each.entity).rows.get(each.id);
          const value = row?.[each.field];

          patch(each.entity, each.id, {
            [each.field]: Array.isArray(value) ? value.filter((id) => id !== each.gone) : undefined,
          });
        }
      }

      for (const [name, set] of removed) {
        const table = tables.get(name);

        set.forEach((id) => {
          table?.rows.delete(id);
          table?.versions.delete(id);
        });
      }
    };
  };

  const provider: DataProvider = {
    async find<E extends AnyEntity>(entity: E, query: FindQuery<E>, signal?: AbortSignal) {
      await wait(signal);

      const rows = [...tableOf(entity).rows.values()];
      const records = rows.flatMap((row) => {
        const record = recordOf(entity, row);

        return matches(entity, record, row, query.where ?? {}) && searched(entity, record, query.search ?? '')
          ? [record]
          : [];
      });
      const sorted = ordered(entity, records, query as FindQuery<AnyEntity>);
      const { offset = 0, limit = sorted.length } = query.page ?? {};

      return {
        records: sorted.slice(offset, offset + limit) as unknown as RecordOf<E>[],
        total: sorted.length,
        can: { create: options.canCreate?.(entity) ?? true },
      };
    },

    async get<E extends AnyEntity>(entity: E, id: string, signal?: AbortSignal) {
      await wait(signal);

      return recordOf(entity, found(entity, id)) as unknown as RecordOf<E>;
    },

    async create<E extends AnyEntity>(entity: E, values: NewValuesOf<E['fields']>) {
      await wait();

      const own = editable(entity, values);

      checkValues(entity, withDefaults(entity, own));

      const id = insert(entity, own);

      return recordOf(entity, found(entity, id)) as unknown as RecordOf<E>;
    },

    async update<E extends AnyEntity>(entity: E, id: string, values: ValuesOf<E['fields']>, version: string) {
      await wait();

      found(entity, id);

      if (String(tableOf(entity).versions.get(id)) !== version) {
        throw new DataError('conflict');
      }

      const own = editable(entity, values);

      checkValues(entity, own, id);
      patch(entity, id, own);

      return recordOf(entity, found(entity, id)) as unknown as RecordOf<E>;
    },

    async remove(entity, ids) {
      await wait();

      ids.forEach((id) => found(entity, id));
      removal(entity, ids)();
    },

    async move(entity, id, to: MovePosition) {
      await wait();

      const table = tableOf(entity);
      const row = found(entity, id);
      const other = 'before' in to ? to.before : to.after;

      found(entity, other);

      const parent = entity.order;

      if (parent !== undefined && table.rows.get(other)?.[parent] !== row[parent]) {
        throw new DataError('invalid', { message: { key: 'moveOutside' } });
      }

      const rest = [...table.rows.entries()].filter(([key]) => key !== id);
      const index = rest.findIndex(([key]) => key === other) + ('before' in to ? 0 : 1);

      rest.splice(index, 0, [id, row]);
      table.rows = new Map(rest);
    },

    async run(action, ids, params) {
      await wait();

      const handler = handlers.get(action as unknown as AnyAction);

      if (handler === undefined) {
        throw new Error(`The action "${action.name}" has no handler of the in-memory adapter.`);
      }

      const entity = action.entity;
      const rows = ids.map((id) => found(entity, id));

      for (const row of rows) {
        const record = recordOf(entity, row) as never;

        if (action.when !== undefined && !action.when(record)) {
          throw new DataError('invalid', { message: { key: 'actionNotPossible' } });
        }
      }

      if (action.target === 'none') {
        handler.run(undefined as never, params as never, db);
      }

      for (const row of rows) {
        const changes = handler.run(row as never, params as never, db);

        if (changes !== undefined) {
          patch(entity, row.id, changes as Record<string, unknown>);
        }
      }
    },
  };

  return provider;
}

// Every right: editing, removing, each of the entity's actions.
function allRights(app: AppSpec, entity: AnyEntity): Readonly<Record<string, boolean>> {
  const actions = Object.values(app.modules).flatMap((module) =>
    module.kind === 'entity' && module.entity === entity ? module.page.actions.map((action) => action.name) : []
  );

  return Object.fromEntries([['edit', true], ['remove', true], ...actions.map((name) => [name, true])]);
}

// The values a form gives, without the computed ones.
function editable(entity: AnyEntity, values: Readonly<Record<string, unknown>>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(values).filter(([key]) => entity.fields[key]?.computed === false));
}

// A new record's values: the fields' defaults where there is no value, a boolean `false`, lists empty.
function withDefaults(entity: AnyEntity, values: Readonly<Record<string, unknown>>): Record<string, unknown> {
  const result: Record<string, unknown> = { ...values };

  for (const [key, field] of Object.entries(entity.fields)) {
    if (field.computed || result[key] !== undefined) {
      continue;
    }

    if (field.default !== undefined) {
      result[key] = field.default;
    } else if (field.kind === 'boolean') {
      result[key] = false;
    } else if (field.multiple || field.kind === 'list' || field.kind === 'files') {
      result[key] = [];
    } else if (field.kind === 'group') {
      result[key] = {};
    }
  }

  return result;
}

const pointsTo = (value: unknown, id: string) => value === id || (Array.isArray(value) && value.includes(id));

const refTitle = (record: Readonly<Record<string, unknown>>, field: string) =>
  (record as unknown as BaseRecord).refs[field]?.map((ref) => ref.title).join(', ');

type Condition = Readonly<Record<string, unknown>>;

// Whether a value meets a condition of `FindQuery` (see `FieldCondition`).
function meets(value: unknown, condition: unknown, collator: Intl.Collator): boolean {
  if (typeof condition !== 'object' || condition === null || Array.isArray(condition) || isTemporalValue(condition)) {
    if (Array.isArray(value)) {
      return [condition].flat().some((each) => value.includes(each));
    }

    return Array.isArray(condition) ? condition.includes(value) : sameValue(value, condition);
  }

  const { empty, contains, startsWith, in: among, min, max } = condition as Condition;
  const text = String(value ?? '').toLowerCase();

  return (empty === undefined || isEmpty(value) === empty)
    && (contains === undefined || text.includes(String(contains).toLowerCase()))
    && (startsWith === undefined || text.startsWith(String(startsWith).toLowerCase()))
    && (among === undefined
      || (Array.isArray(among)
        && (Array.isArray(value) ? value.some((each) => among.includes(each)) : among.includes(value))))
    && (min === undefined || (!isEmpty(value) && compareValues(undefined, value, min, collator) >= 0))
    && (max === undefined || (!isEmpty(value) && compareValues(undefined, value, max, collator) <= 0));
}

const isTemporalValue = (value: object) => Object.prototype.toString.call(value).startsWith('[object Temporal.');
