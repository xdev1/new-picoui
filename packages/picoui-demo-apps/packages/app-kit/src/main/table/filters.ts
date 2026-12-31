import type { FilterValue } from 'picoui';

import type { ColumnSpec } from './columns.js';

export { filterKindOf, whereOf };

type Values = Readonly<Record<string, FilterValue>>;

/** Which filter a column has: `related` chooses among the records of its relation; none for what cannot be asked. */
function filterKindOf({ field, relation, name, isQueryable }: ColumnSpec) {
  if (!isQueryable) {
    return undefined;
  }

  switch (field.kind) {
    case 'text':
    case 'longText':
    case 'email':
    case 'url':
      return relation !== undefined && !name.includes('.') ? 'related' : 'text';

    case 'number':
      // Nobody types a file's size in bytes.
      return field.format === 'bytes' ? undefined : 'number';

    case 'date':
    case 'dateTime':
    case 'instant':
      return 'date';

    case 'boolean':
      return 'boolean';

    case 'choice':
    case 'oneOf':
      return 'choice';

    default:
      return undefined;
  }
}

const isObject = (value: FilterValue | undefined): value is Values =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// A range without a start and an end asks nothing.
const isUnlimited = (value: Values) => [value['from'], value['to']].every((each) => (each ?? '') === '');

/** The values of the table's filters as conditions of a query. */
function whereOf(columns: readonly ColumnSpec[], filters: Values): Readonly<Record<string, unknown>> {
  const result: Record<string, unknown> = {};

  for (const column of columns) {
    const { path, relation = '', field } = column;
    const value = filters[path] ?? null;

    if (value === null) {
      continue;
    }

    switch (filterKindOf(column)) {
      case 'text':
        if (isObject(value) && typeof value['text'] === 'string' && value['text'] !== '') {
          result[path] = { contains: value['text'] };
        } else if (typeof value === 'string' && value !== '') {
          result[path] = { contains: value };
        }

        break;

      case 'number':
        if (isObject(value) && !isUnlimited(value)) {
          result[path] = range(value['from'] ?? undefined, value['to'] ?? undefined);
        }

        break;

      case 'date':
        if (isObject(value) && !isUnlimited(value)) {
          result[path] = dateRange(field, value);
        }

        break;

      case 'boolean':
        result[path] = value;
        break;

      case 'choice': {
        const values = [value].flat();

        if (values.length > 0) {
          result[path] = { in: values };
        }

        break;
      }

      case 'related': {
        // Two columns of one relation: the records both name.
        const ids = [value].flat();
        const before = (result[relation] as { readonly in: readonly unknown[] } | undefined)?.in;

        if (ids.length > 0) {
          result[relation] = { in: before === undefined ? ids : before.filter((id) => ids.includes(id as never)) };
        }

        break;
      }
    }
  }

  return result;
}

const range = (min: unknown, max: unknown) => ({
  ...(min === undefined ? {} : { min }),
  ...(max === undefined ? {} : { max }),
});

const startOfDay = { hour: 0 } as const;
const endOfDay = { hour: 23, minute: 59, second: 59, millisecond: 999 } as const;

// The days from the start of the first to the end of the last, for a moment those of the user's time zone.
function dateRange(field: ColumnSpec['field'], value: Values): object {
  const { kind } = field;
  const zone = field.kind === 'dateTime' && field.zone;
  const day = (text: FilterValue | undefined) =>
    typeof text === 'string' && text !== '' ? Temporal.PlainDate.from(text) : undefined;
  const from = day(value['from']);
  const to = day(value['to']);

  if (kind === 'date') {
    return range(from, to);
  }

  const at = (date: Temporal.PlainDate | undefined, time: Temporal.PlainTimeLike) => {
    const local = date?.toPlainDateTime(time);

    if (local === undefined || (kind === 'dateTime' && zone !== true)) {
      return local;
    }

    const zoned = local.toZonedDateTime(Temporal.Now.timeZoneId());

    return kind === 'instant' ? zoned.toInstant() : zoned;
  };

  return range(at(from, startOfDay), at(to, endOfDay));
}
