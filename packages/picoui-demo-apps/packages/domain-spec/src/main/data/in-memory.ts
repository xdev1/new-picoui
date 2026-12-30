import type {
  AnyEntity,
  AnyFieldSpec,
  BaseRecord,
  ChangeLimits,
  CheckRule,
  DataProvider,
  DomainSpec,
  FieldMap,
  FieldMessage,
  FileRef,
  FindQuery,
  InMemoryOptions,
  MovePosition,
  NewValuesOf,
  RecordOf,
  RecordRef,
  RecordStore,
  RemoveRule,
  SaveRule,
  SeedRecords,
  StoredRecord,
  ValuesOf,
} from '../api/index.js';
import { withoutUnasked } from '../shared/conditions.js';
import { fieldAt, relationsTo } from '../shared/model.js';
import { compareValues, isEmpty, readPath, sameValue } from '../shared/values.js';
import { DataError } from './data-error.js';

export { inMemoryProvider, seed };

type Row = Record<string, unknown> & { id: string };

type Table = { entity: AnyEntity; rows: Map<string, Row>; versions: Map<string, number>; next: number };

/** An entity's first records, typed by its fields. */
function seed<E extends AnyEntity>(
  entity: E,
  records: readonly (NewValuesOf<E['fields']> & { readonly id?: string })[],
): SeedRecords {
  return { entity, records };
}

/**
 * The kit's data provider in memory, for demos and tests: the domain's entities with their relations (counts,
 * what a delete does, links), queries, versions, orders, and its rules (the computed values, the filters, what may be
 * changed, what a change brings along) and actions. A change is made as a whole or, when something refuses it, not at
 * all.
 */
function inMemoryProvider(domain: DomainSpec, options: InMemoryOptions = {}): DataProvider {
  const tables = new Map<string, Table>();
  const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

  for (const entity of domain.entities) {
    tables.set(entity.name, { entity, rows: new Map(), versions: new Map(), next: 1 });
  }

  const tableOf = (entity: AnyEntity) => {
    const table = tables.get(entity.name);

    if (table === undefined) {
      throw new Error(`The entity "${entity.name}" is not one of the domain's.`);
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

  const db: RecordStore = {
    all: <E extends AnyEntity>(entity: E) => [...tableOf(entity).rows.values()] as unknown as StoredRecord<E>[],
    get: <E extends AnyEntity>(entity: E, id: string) =>
      tableOf(entity).rows.get(id) as unknown as StoredRecord<E> | undefined,
    insert: (entity, values) => insert(entity, values),
    patch: (entity, id, values) => patch(entity, id, values),
    remove: (entity, ids) => {
      removal(entity, ids)();
    },
    move: (entity, id, to) => moveRow(entity, id, to),
  };

  for (const { entity, records } of options.seed ?? []) {
    for (const record of records) {
      insert(entity, record, record.id);
    }
  }

  // An entity's rules of one kind, merged: the app may give them in several pieces.
  const computers = new Map<string, Record<string, unknown>>();
  const filterers = new Map<string, Record<string, unknown>>();
  const savers = new Map<string, SaveRule['run'][]>();
  const checkers = new Map<string, CheckRule['run'][]>();
  const removers = new Map<string, RemoveRule['run'][]>();
  const limits = new Map<string, ChangeLimits[]>();

  const add = <T>(lists: Map<string, T[]>, entity: AnyEntity, rule: T) =>
    lists.set(entity.name, [...(lists.get(entity.name) ?? []), rule]);

  for (const rule of domain.rules) {
    const { entity } = rule;

    switch (rule.kind) {
      case 'save':
        add(savers, entity, rule.run);
        break;

      case 'check':
        add(checkers, entity, rule.run);
        break;

      case 'remove':
        add(removers, entity, rule.run);
        break;

      case 'allow':
        add(limits, entity, rule);
        break;

      case 'computed':
        computers.set(entity.name, { ...computers.get(entity.name), ...rule.values });
        break;

      case 'filters':
        filterers.set(entity.name, { ...filterers.get(entity.name), ...rule.filters });
        break;
    }
  }

  // All of a change or nothing: what refuses it may come after a part of it is made (a rule that throws).
  const asOne = <T>(change: () => T): T => {
    const before = [...tables.values()].map((table) => ({
      table,
      rows: new Map(table.rows),
      versions: new Map(table.versions),
      next: table.next,
    }));

    try {
      return change();
    } catch (error) {
      before.forEach(({ table, ...state }) => Object.assign(table, state));

      throw error;
    }
  };

  // Whether the state of a record allows a change of the user's.
  const isAllowedByState = (entity: AnyEntity, row: Row, change: 'edit' | 'remove') =>
    (limits.get(entity.name) ?? []).every((each) => each[change]?.(row as never, db) !== false);

  const refuseUnlessAllowed = (entity: AnyEntity, row: Row, change: 'edit' | 'remove') => {
    if (!isAllowedByState(entity, row, change)) {
      throw new DataError('invalid', { message: { key: 'actionNotPossible' } });
    }

    if (recordOf(entity, row).can[change] === false) {
      throw new DataError('forbidden');
    }
  };

  // The app's own checks of a record that is about to be saved.
  const checkRules = (entity: AnyEntity, row: Row, before: Row | undefined) => {
    const fields: Record<string, FieldMessage> = {};

    for (const run of checkers.get(entity.name) ?? []) {
      const refusal = run(row as never, before as never, db);

      if (typeof refusal === 'string') {
        throw new DataError('invalid', { message: { key: refusal } });
      }

      for (const [path, message] of Object.entries(refusal ?? {})) {
        if (message !== undefined) {
          fields[path] ??= typeof message === 'string' ? { key: message } : message;
        }
      }
    }

    if (Object.keys(fields).length > 0) {
      throw new DataError('invalid', { fields });
    }
  };

  // After a record was created or updated: what the app's rules say it brings along.
  const saved = (entity: AnyEntity, id: string, before: Row | undefined) => {
    for (const run of savers.get(entity.name) ?? []) {
      const row = tableOf(entity).rows.get(id);
      const changes = row === undefined ? undefined : run(row as never, before as never, db);

      if (changes !== undefined) {
        patch(entity, id, changes);
      }
    }
  };

  const titleOf = (entity: AnyEntity, id: string) => {
    const row = tableOf(entity).rows.get(id);

    return row === undefined ? id : String(row[entity.title] ?? id);
  };

  // A record as the provider gives it: its values with the computed ones, its refs, version and rights.
  const recordOf = (entity: AnyEntity, row: Row) => {
    const values: Record<string, unknown> = { ...row, ...(entity.file ? fileValues(row) : {}) };
    const ownComputers = computers.get(entity.name) ?? {};

    for (const [key, field] of Object.entries(entity.fields)) {
      if (field.kind === 'count' && field.target !== undefined && field.via !== undefined) {
        const via = field.via;

        values[key] = [...tableOf(field.target()).rows.values()].filter((other) => pointsTo(other[via], row.id)).length;
      } else if (field.computed && !(entity.file && fileKeys.has(key))) {
        values[key] = (ownComputers[key] as ((record: Row, records: RecordStore) => unknown) | undefined)?.(row, db);
      }
    }

    const refs: Record<string, RecordRef[]> = {};

    for (const { path, field } of relationPaths(entity.fields)) {
      const target = field.target?.();

      if (target !== undefined) {
        refs[path] = idsAt(values, path).map((id) => ({ entity: target.name, id, title: titleOf(target, id) }));
      }
    }

    const rights: Record<string, boolean> = { ...(options.can?.(entity, values) ?? allRights) };

    for (const change of ['edit', 'remove'] as const) {
      if (!isAllowedByState(entity, row, change)) {
        rights[change] = false;
      }
    }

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
          | ((record: Row, value: unknown, records: RecordStore) => boolean)
          | undefined;

        if (filter === undefined) {
          throw new Error(`The filter "${key}" of "${entity.name}" has no function among the domain's rules.`);
        }

        return filter(row, condition, db);
      }

      return meets(readPath(record, key), condition, collator);
    });

  const searched = (entity: AnyEntity, record: Readonly<Record<string, unknown>>, text: string) => {
    const lower = text.trim().toLowerCase();

    return lower === '' || entity.search.some((key) => {
      const value = entity.fields[key]?.kind === 'belongsTo' ? refTitle(record, key) : record[key];

      return String(value ?? '').toLowerCase().includes(lower);
    });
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
    const { unasked } = withoutUnasked(entity.fields, values);

    for (const [key, field] of Object.entries(entity.fields)) {
      if (field.computed) {
        continue;
      }

      if (field.presence === 'required' && isEmpty(values[key]) && !unasked.has(key)) {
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

      for (const relation of relationsTo(domain, current)) {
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

    // A relation within a group or a list (an order's lines) has no record of its own to delete or to clear.
    for (const { entity: other, rows } of tables.values()) {
      for (const { path, field } of relationPaths(other.fields).filter((each) => each.path.includes('.'))) {
        const gone = removed.get(field.target?.().name ?? '');

        for (const row of gone === undefined ? [] : rows.values()) {
          if (idsAt(row, path).some((id) => gone?.has(id))) {
            cleared.push({ entity: other, id: row.id, field: '', gone: '' });
          }
        }
      }
    }

    const restricted = cleared.find((each) =>
      each.field === '' && removed.get(each.entity.name)?.has(each.id) !== true
    );

    if (restricted !== undefined) {
      throw new DataError('invalid', {
        message: { key: 'removeRestricted', params: { entity: restricted.entity.name } },
      });
    }

    return (
      onClear?: (entity: AnyEntity, id: string, before: Row) => void,
      onGone?: (entity: AnyEntity, row: Row) => void,
    ) => {
      const gone: { entity: AnyEntity; row: Row }[] = [];

      for (const [name, set] of removed) {
        const table = tables.get(name);

        set.forEach((id) => {
          const row = table?.rows.get(id);

          if (table !== undefined && row !== undefined) {
            gone.push({ entity: table.entity, row });
          }

          table?.rows.delete(id);
          table?.versions.delete(id);
        });
      }

      for (const each of cleared) {
        const row = tableOf(each.entity).rows.get(each.id);

        if (row !== undefined) {
          const value = row[each.field];

          patch(each.entity, each.id, {
            [each.field]: Array.isArray(value) ? value.filter((id) => id !== each.gone) : undefined,
          });
          onClear?.(each.entity, each.id, row);
        }
      }

      gone.forEach((each) => onGone?.(each.entity, each.row));
    };
  };

  // A record's new place in the order of its table, next to one of the same parent, and the values it gets there.
  const moveRow = (entity: AnyEntity, id: string, to: MovePosition) => {
    const table = tableOf(entity);
    const other = 'before' in to ? to.before : 'after' in to ? to.after : undefined;
    const parent = entity.order;
    const before = found(entity, id);

    if (other !== undefined && parent !== undefined && found(entity, other)[parent] !== before[parent]) {
      throw new DataError('invalid', { message: { key: 'moveOutside' } });
    }

    if (to.values !== undefined) {
      patch(entity, id, editable(entity, to.values));
    }

    if (other === undefined || other === id) {
      return;
    }

    const row = found(entity, id);
    const rest = [...table.rows.entries()].filter(([key]) => key !== id);
    const index = rest.findIndex(([key]) => key === other) + ('before' in to ? 0 : 1);

    rest.splice(index, 0, [id, row]);
    table.rows = new Map(rest);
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
      const sorted = ordered(entity, records, query as unknown as FindQuery<AnyEntity>);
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

      const own = withoutUnasked(entity.fields, withDefaults(entity, editable(entity, values))).values;

      checkValues(entity, own);
      checkRules(entity, { ...own, id: '' }, undefined);

      return asOne(() => {
        const id = insert(entity, own);

        saved(entity, id, undefined);

        return recordOf(entity, found(entity, id)) as unknown as RecordOf<E>;
      });
    },

    async update<E extends AnyEntity>(entity: E, id: string, values: ValuesOf<E['fields']>, version: string) {
      await wait();

      const before = found(entity, id);

      if (String(tableOf(entity).versions.get(id)) !== version) {
        throw new DataError('conflict');
      }

      refuseUnlessAllowed(entity, before, 'edit');

      const own = withoutUnasked(entity.fields, { ...before, ...editable(entity, values) }).values;

      checkValues(entity, own, id);
      checkRules(entity, { ...own, id }, before);

      return asOne(() => {
        patch(entity, id, own);
        saved(entity, id, before);

        return recordOf(entity, found(entity, id)) as unknown as RecordOf<E>;
      });
    },

    async remove(entity, ids) {
      await wait();

      ids.forEach((id) => refuseUnlessAllowed(entity, found(entity, id), 'remove'));

      asOne(() => {
        // A record that loses a relation by it is saved without it, with what a save brings along.
        removal(entity, ids)(
          saved,
          (gone, row) => removers.get(gone.name)?.forEach((run) => run(row as never, db)),
        );
      });
    },

    async move(entity, id, to: MovePosition) {
      await wait();
      refuseUnlessAllowed(entity, found(entity, id), 'edit');
      asOne(() => moveRow(entity, id, to));
    },

    async run(action, ids, params) {
      await wait();

      if (action.run === undefined) {
        throw new Error(`The action "${action.name}" does not say what it does (\`run\`).`);
      }

      const run = action.run as (record: Row | undefined, params: unknown, records: RecordStore) => object | void;

      const entity = action.entity;
      const rows = ids.map((id) => found(entity, id));

      for (const row of rows) {
        const record = recordOf(entity, row) as never;

        if (action.when !== undefined && !action.when(record)) {
          throw new DataError('invalid', { message: { key: 'actionNotPossible' } });
        }
      }

      asOne(() => {
        if (action.target === 'none') {
          run(undefined, params, db);
        }

        for (const row of rows) {
          const changes = run(row, params, db);

          if (changes !== undefined) {
            patch(entity, row.id, changes as Record<string, unknown>);
          }
        }
      });
    },
  };

  return provider;
}

const fileKeys = new Set(['type', 'size', 'uploadedBy', 'uploadedAt']);

// What a file's record says of its file; its type is its name's extension, which a new name may change.
function fileValues(row: Row): Record<string, unknown> {
  const file = (row['file'] as readonly FileRef[] | undefined)?.[0];
  const extension = /\.([^.]+)$/.exec(String(row['name'] ?? ''))?.[1];

  return {
    type: extension?.toUpperCase() ?? 'FILE',
    size: file?.size,
    uploadedBy: file?.uploadedBy,
    uploadedAt: file?.uploadedAt.toZonedDateTimeISO(Temporal.Now.timeZoneId()).toPlainDateTime(),
  };
}

type RelationPath = { readonly path: string; readonly field: AnyFieldSpec };

// The relations among the fields, also those within a group or a list (`lines.product`).
const relationPaths = (map: FieldMap): readonly RelationPath[] =>
  Object.entries(map).flatMap(([key, field]) => {
    if (field.kind === 'belongsTo') {
      return [{ path: key, field }];
    }

    return field.kind === 'group' || field.kind === 'list'
      ? relationPaths(field.fields ?? {}).map((inner) => ({ ...inner, path: `${key}.${inner.path}` }))
      : [];
  });

// The ids at a relation's path, of a list those of all its items.
function idsAt(value: unknown, path: string): readonly string[] {
  if (Array.isArray(value)) {
    return [...new Set(value.flatMap((each) => idsAt(each, path)))];
  }

  if (path === '') {
    return typeof value === 'string' ? [value] : [];
  }

  const [head = '', ...rest] = path.split('.');

  return typeof value === 'object' && value !== null
    ? idsAt((value as Record<string, unknown>)[head], rest.join('.'))
    : [];
}

// Every right; an action is allowed unless it is named as not.
const allRights: Readonly<Record<string, boolean>> = { edit: true, remove: true };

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

    // A field that was emptied (`undefined`) stays empty.
    if (field.default !== undefined && !(key in values)) {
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
