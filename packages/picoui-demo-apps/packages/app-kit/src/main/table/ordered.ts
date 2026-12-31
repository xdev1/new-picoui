import type { RowMove } from 'picoui';

import type { RecordRow } from './columns.js';

export type { OrderedPart, Placed };
export { GROUP_KEY, moveOf, NUMBER_KEY, orderedParts, rowsOf };

// The records of one parent that have an order of their own: as one list, or in groups by a relation whose records have
// an order within the same parent too (an agenda's items in its sections).

/** A group with its records. Without groups the whole list is one, whose `key` and `title` are `''`. */
type OrderedPart = {
  /** The id of the group's record; `''` for the records in no group, which are the last part. */
  readonly key: string;
  /** Its heading, after its number. */
  readonly title: string;
  readonly rows: readonly RecordRow[];
};

type Group = { readonly id: string; readonly title: string };

// What a row has besides its record: its number and its group.
const NUMBER_KEY = '$number';
const GROUP_KEY = '$group';

/** The groups, also empty ones, each with its records, then those in none, if there are any. */
function orderedParts(
  records: readonly RecordRow[],
  groups: readonly Group[],
  by: string | undefined,
  numbered: boolean,
  other: string,
): readonly OrderedPart[] {
  const known = new Set(groups.map(({ id }) => id));
  const isFlat = groups.length === 0;

  const keyOf = (record: RecordRow) => {
    const key = by === undefined ? undefined : record[by];

    return typeof key === 'string' && known.has(key) ? key : '';
  };

  return [...groups, { id: '', title: isFlat ? '' : other }]
    .map(({ id, title }) => ({ key: id, title, records: records.filter((record) => keyOf(record) === id) }))
    .filter((part) => isFlat || part.key !== '' || part.records.length > 0)
    .map(({ key, title, records: own }, index) => ({
      key,
      title: isFlat || !numbered ? title : `${index + 1}. ${title}`,
      rows: own.map((record, position) => ({
        ...record,
        [NUMBER_KEY]: isFlat ? String(position + 1) : `${index + 1}.${position + 1}`,
        [GROUP_KEY]: key,
      })),
    }));
}

/** The one page of the table. A search (`found`) leaves out groups without a match; the numbers stay. */
function rowsOf(parts: readonly OrderedPart[], found?: ReadonlySet<string>) {
  const shown = parts.map(({ key, rows }) => ({
    key,
    total: rows.length,
    rows: found === undefined ? rows : rows.filter(({ id }) => found.has(id)),
  }));
  const rows = shown.flatMap((part) => part.rows);

  return {
    rows,
    total: rows.length,
    groups: shown.filter((part) => found === undefined || part.rows.length > 0).map(({ key, total }) => ({
      key,
      total,
    })),
  };
}

/** Where a row goes: beside another record, into another group, or both. */
type Placed = {
  readonly place?: { readonly after: string } | { readonly before: string };
  readonly changes?: Readonly<Record<string, string | undefined>>;
};

/**
 * The place a row was dragged to: beside a neighbor of the same group. The table's neighbors are those on the page, so at
 * a group's start or end one is of another group.
 */
function moveOf({ row, group = '', after, before }: RowMove<RecordRow>, by: string | undefined): Placed {
  const keyOf = (each: RecordRow) => String(each[GROUP_KEY] ?? '');
  const isBeside = (other: RecordRow | undefined): other is RecordRow =>
    other !== undefined && (by === undefined || keyOf(other) === group);
  const place = isBeside(after) ? { after: after.id } : isBeside(before) ? { before: before.id } : undefined;
  const isSame = by === undefined || keyOf(row) === group;

  return {
    ...(place === undefined ? {} : { place }),
    ...(isSame ? {} : { changes: { [by]: group === '' ? undefined : group } }),
  };
}
