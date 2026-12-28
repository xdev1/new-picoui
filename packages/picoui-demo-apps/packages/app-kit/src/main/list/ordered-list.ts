import type { RowMove } from 'picoui';

import type { AnyEntity, DataProvider, FindQuery, FindResult, MovePosition, RecordOf } from '../api/index.js';
import type { DataCache, Watch } from '../data/data-cache.js';
import type { DataQuery } from '../data/queries.js';
import { entityKey, isBelow, listQuery } from '../data/queries.js';
import { groupTargetOf } from '../shared/model.js';
import type { AnyRecord, Values } from '../shared/view-kit.js';
import { createKept } from '../shared/watching.js';
import { recordTitle } from '../texts/labels.js';
import type { KitTexts } from '../texts/texts.js';
import type { CachedRowSource, RecordRow } from './row-source.js';
import { until } from './row-source.js';

export type { GroupedRecords, OrderedItem, OrderedOptions, OrderedPart };
export { createOrderedSource, GROUP_KEY, moveOf, NUMBER_KEY, watchOrdered };

// The records of an entity with an order of its own, all of one parent: as one list, or in groups by a relation field
// whose records have an order within the same parent too (an agenda's items in its sections).

/** Which records: of an entity with an `order`, those of one parent (`where`). */
type OrderedOptions = {
  readonly entity: AnyEntity;
  readonly where: Values;
  /** The relation field whose records are the groups. */
  readonly group: string | undefined;
  readonly numbered: boolean;
};

/** A record at its place. `R` is its type. */
type OrderedItem<R = AnyRecord> = {
  /** `2`, in a group `2.1`; `''` without numbers. */
  readonly number: string;
  /** The record's title, after its number: `2. Finance`, `2.1 Annual accounts`. */
  readonly title: string;
  readonly record: R;
};

/** A group with its records. Without groups the whole list is one, whose `key` and `title` are `''`. */
type OrderedPart<R = AnyRecord> = {
  /** The group's record's id; `''` for the records in no group, which are the last part. */
  readonly key: string;
  /** The group's title, after its number. */
  readonly title: string;
  readonly items: readonly OrderedItem<R>[];
};

/** The records of an entity in their groups, each numbered by its place. */
type GroupedRecords<E extends AnyEntity> = readonly OrderedPart<RecordOf<E>>[];

// What a row has besides its record: its number and its group.
const NUMBER_KEY = '$number';
const GROUP_KEY = '$group';

type Found = Pick<FindResult<AnyEntity>, 'records'>;

type OrderedQueries = {
  readonly items: DataQuery<Found>;
  readonly groups: DataQuery<Found> | undefined;
};

// All records in their order: no page.
function queriesOf(data: DataProvider, { entity, where, group }: OrderedOptions): OrderedQueries {
  const all = (of: AnyEntity, conditions: Values) =>
    listQuery(data, of, { where: conditions as NonNullable<FindQuery<AnyEntity>['where']>, sort: [] });
  const target = groupTargetOf(entity, group);

  return {
    items: all(entity, where),
    groups: target?.order === undefined ? undefined : all(target, { [target.order]: where[entity.order ?? ''] }),
  };
}

const numberedTitle = (number: string, title: string) =>
  number === '' ? title : number.includes('.') ? `${number} ${title}` : `${number}. ${title}`;

// The groups, also empty ones, each with its records, then those in none, if there are any; without groups all of them.
function partsOf(
  { entity, group, numbered }: OrderedOptions,
  groups: readonly AnyRecord[],
  records: readonly AnyRecord[],
  texts: KitTexts,
): readonly OrderedPart[] {
  const target = groupTargetOf(entity, group);
  const known = new Set(groups.map((each) => each.id));
  const keyOf = (record: AnyRecord) => {
    const key = group === undefined ? undefined : record[group];

    return typeof key === 'string' && known.has(key) ? key : '';
  };
  const flat = groups.length === 0;

  const parts = [
    ...groups.map((each) => ({ key: each.id, title: target === undefined ? '' : recordTitle(target, each) })),
    { key: '', title: flat ? '' : texts.kit('otherGroup') },
  ].map((part) => ({ ...part, records: records.filter((record) => keyOf(record) === part.key) }));

  return parts
    .filter((part) => flat || part.key !== '' || part.records.length > 0)
    .map(({ key, title, records: own }, index) => ({
      key,
      title: flat || !numbered ? title : numberedTitle(String(index + 1), title),
      items: own.map((record, position) => {
        const number = !numbered ? '' : flat ? String(position + 1) : `${index + 1}.${position + 1}`;

        return { number, title: numberedTitle(number, recordTitle(entity, record)), record };
      }),
    }));
}

const recordsOf = (found: Found | undefined) => (found?.records ?? []) as readonly AnyRecord[];

/** The records in their groups, followed; `undefined` while they load the first time. */
function watchOrdered(
  cache: DataCache,
  data: DataProvider,
  texts: KitTexts,
  options: OrderedOptions,
): Watch<readonly OrderedPart[] | undefined> {
  const queries = queriesOf(data, options);
  const items = cache.watch(queries.items);
  const groups = queries.groups === undefined ? undefined : cache.watch(queries.groups);
  const keep = createKept<readonly OrderedPart[]>();

  return {
    state: () => {
      const foundItems = items.state();
      const foundGroups = groups?.state();

      return foundItems.isPending || foundGroups?.isPending === true
        ? undefined
        : keep(
          [foundItems.data, foundGroups?.data],
          () => partsOf(options, recordsOf(foundGroups?.data), recordsOf(foundItems.data), texts),
        );
    },
    subscribe: (listener) => {
      const ends = [items.subscribe(listener), groups?.subscribe(listener)];

      return () => ends.forEach((end) => end?.());
    },
  };
}

/**
 * The records as the one page of a table: the rows with their number and their group's key, and the groups' totals. A
 * search leaves out the groups without a match; the numbers stay those of the whole list. `current` is read at each
 * load.
 */
function createOrderedSource(
  cache: DataCache,
  current: () => { readonly data: DataProvider; readonly texts: KitTexts; readonly options: OrderedOptions },
): CachedRowSource<RecordRow> {
  const load = async (search: string) => {
    const { data, texts, options } = current();
    const { items, groups } = queriesOf(data, options);
    const where = options.where as NonNullable<FindQuery<AnyEntity>['where']>;

    const [allItems, allGroups, found] = await Promise.all([
      cache.load(items),
      groups === undefined ? undefined : cache.load(groups),
      search === '' ? undefined : cache.load(listQuery(data, options.entity, { where, search, sort: [] })),
    ]);
    const matches = found === undefined ? undefined : new Set(found.records.map((record) => record.id));

    const parts = partsOf(options, recordsOf(allGroups), recordsOf(allItems), texts).map(({ key, items: own }) => ({
      key,
      total: own.length,
      rows: own.flatMap(({ number, record }): RecordRow[] =>
        matches === undefined || matches.has(record.id)
          ? [{ ...record, [NUMBER_KEY]: number, [GROUP_KEY]: key }]
          : []
      ),
    }));
    const rows = parts.flatMap((part) => part.rows);

    return {
      rows,
      total: rows.length,
      groups: parts.filter((part) => matches === undefined || part.rows.length > 0).map(({ key, total }) => ({
        key,
        total,
      })),
    };
  };

  return {
    load: ({ search }, signal) => until(signal, load(search.trim())),
    onChange: (listener) =>
      cache.onStale((key) => {
        const { entity, group } = current().options;
        const target = groupTargetOf(entity, group);

        if (isBelow(key, entityKey(entity)) || (target !== undefined && isBelow(key, entityKey(target)))) {
          listener();
        }
      }),
  };
}

/**
 * The place a row was dragged to: beside a neighbor of the same group, with the group where it is another one. The
 * table's neighbors are those on the page, so at a group's start or end one is of another group.
 */
function moveOf(
  { row, group = '', after, before }: RowMove<RecordRow>,
  parts: readonly OrderedPart[] | undefined,
  field: string | undefined,
): MovePosition | undefined {
  const keyOf = (id: string) => parts?.find((part) => part.items.some((item) => item.record.id === id))?.key ?? '';
  const isBeside = (other: RecordRow | undefined): other is RecordRow =>
    other !== undefined && (field === undefined || keyOf(other.id) === group);
  const place = isBeside(after) ? { after: after.id } : isBeside(before) ? { before: before.id } : undefined;

  if (field === undefined || keyOf(row.id) === group) {
    return place;
  }

  return { ...place, values: { [field]: group === '' ? undefined : group } };
}
